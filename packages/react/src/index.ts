import { readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { componentFrontend, type Source } from '@rafaelaugusto/mavis-compiler-frontend'
import {
  AuthoredFile,
  Models,
  typeErrors,
  type Context,
} from '@rafaelaugusto/mavis-compiler-typescript'
import { readSheet, type Sheet } from '@rafaelaugusto/mavis-compiler-ui'
import { ReactBindings } from './bindings.js'
import { lowerComponent } from './component.js'
import { snapshotHandlers } from './snapshots.js'

export const reactFrontend = componentFrontend({
  name: 'react',
  modulePath: (path) => path,
  unreadable: 'export default function Invalid(props: any): any { return null }',
  options: {
    jsx: ts.JsxEmit.ReactJSX,
    allowImportingTsExtensions: true,
    noUncheckedSideEffectImports: false,
  },
  read(file, path, diagnostics) {
    const syntax = ts.createSourceFile(
      path,
      file.text,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    )
    const imports: Source['imports'] = []
    const sheet: Sheet = { rules: [] }
    for (const statement of syntax.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
        continue
      const specifier = statement.moduleSpecifier.text
      if (!specifier.startsWith('.')) continue
      const absolute = resolve(dirname(path), specifier)
      const span = file.span(statement.moduleSpecifier.getStart(), statement.moduleSpecifier.end)
      if (specifier.endsWith('.css') && !statement.importClause) {
        if (!statSync(absolute, { throwIfNoEntry: false })?.isFile()) {
          diagnostics.push({
            code: 'missing-stylesheet',
            message: `${specifier} was not found`,
            span,
          })
          continue
        }
        const css = new AuthoredFile(
          join(dirname(file.path), specifier),
          readFileSync(absolute, 'utf8'),
        )
        sheet.rules.push(...readSheet([{ text: css.text, offset: 0 }], css, diagnostics).rules)
        continue
      }
      const clause = statement.importClause
      if (!clause?.name || clause.isTypeOnly || clause.namedBindings) continue
      const resolved = ts.resolveModuleName(
        specifier,
        path,
        { moduleResolution: ts.ModuleResolutionKind.Bundler },
        ts.sys,
      ).resolvedModule?.resolvedFileName
      if (
        (resolved && extname(resolved) === '.tsx') ||
        specifier.endsWith('.tsx') ||
        (!resolved && !extname(specifier))
      ) {
        imports.push({
          name: clause.name.text,
          from: resolved ? relative(dirname(path), resolved) : specifier,
          span,
        })
      }
    }
    return {
      text: file.text,
      imports,
      sheet,
      draft(name, project, shared, imported, diagnostics) {
        const source = project.program.getSourceFile(path)!
        const errors = typeErrors(project, source, ({ start, end }) => file.span(start, end))
        diagnostics.push(...errors)
        if (errors.length) return undefined
        const bindings = new ReactBindings(project.checker)
        const context: Context = {
          ...project,
          bindings,
          diagnostics,
          models: new Models(project.checker, shared),
          locals: new Map(),
          variables: new Map(),
          span: (node) => file.span(node.getStart(source), node.end),
        }
        const draft = lowerComponent(name, source, imported, bindings, context)
        return {
          ...draft,
          finish(component) {
            draft.finish?.(component)
            snapshotHandlers(component, bindings, source, imported, diagnostics)
          },
        }
      },
    }
  },
})
