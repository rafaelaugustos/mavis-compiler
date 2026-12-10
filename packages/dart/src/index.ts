import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import { placeComponents, type LayoutDraft } from '@rafaelaugusto/mavis-compiler-frontend'
import { AuthoredFile, changingReads, sharedArrays } from '@rafaelaugusto/mavis-compiler-typescript'
import { readSheet, type Node } from '@rafaelaugusto/mavis-compiler-ui'

interface DartOutput {
  drafts: {
    declared: Omit<ir.Component, 'view'>
    root: Node
    styles: { path: string; span: ir.Span }[]
  }[]
  models: ir.Model[]
  natives: ir.Native[]
  requirements: ir.NativeRequirements[]
  diagnostics: ir.Diagnostic[]
}

/**
 * A draft with each `print` the frontend read as a log of its values, written as `console.log`
 * writes them, under the name of its component.
 */
function logged<T>(value: T, models: readonly ir.Model[], category: string): T {
  if (Array.isArray(value)) return value.map((item: unknown) => logged(item, models, category)) as T
  if (!value || typeof value !== 'object') return value
  const node = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, logged(item, models, category)]),
  ) as Record<string, unknown>
  if (node.kind !== 'log' || !Array.isArray(node.parts)) return node as T
  const { parts, ...log } = node
  return {
    ...log,
    category,
    message: ir.logText(parts as ir.Expression[], (name) => models.find((m) => m.name === name)),
  } as T
}

const worker = fileURLToPath(new URL('../bin/frontend.dart', import.meta.url))

function packageConfig(directory: string): string | undefined {
  const config = join(directory, '.dart_tool', 'package_config.json')
  if (existsSync(join(directory, 'pubspec.yaml'))) return existsSync(config) ? config : undefined
  const parent = dirname(directory)
  return parent === directory ? undefined : packageConfig(parent)
}

export const dartFrontend: ir.Frontend = {
  name: 'dart',
  lower({ root, files, theme }) {
    const empty: ir.Module = { version: ir.IR_VERSION, models: [], components: [] }
    if (!files.length) return { module: empty, diagnostics: [] }
    const file = relative(root, resolve(root, files[0]!))
    const fail = (message: string) => ({
      module: empty,
      diagnostics: [
        { code: 'dart-frontend', message, span: new AuthoredFile(file, '').span(0, 0) },
      ],
    })
    const config = packageConfig(dirname(resolve(root, file)))
    if (!config)
      return fail('Run dart pub get in the Dart project with the mavis-compiler path dependency.')
    const result = spawnSync('dart', [`--packages=${config}`, worker], {
      input: JSON.stringify({ root: resolve(root), files }),
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
    if (result.error || result.status !== 0)
      return fail(
        result.error?.message.includes('ENOENT')
          ? 'Install the Dart SDK and put dart on PATH.'
          : result.stderr.trim() || result.error?.message || 'The Dart analyzer could not start.',
      )
    const read = JSON.parse(result.stdout) as DartOutput
    const { models, natives, requirements, diagnostics } = read
    const drafts = read.drafts.map((draft) => logged(draft, models, draft.declared.name))
    if (diagnostics.length) return { module: empty, diagnostics: diagnostics.sort(ir.byPosition) }
    const layout: LayoutDraft[] = drafts.map(({ declared, root: node, styles }) => {
      let variables = theme
      const rules = styles.flatMap(({ path, span }) => {
        let contents: string
        try {
          contents = readFileSync(resolve(root, path), 'utf8')
        } catch {
          diagnostics.push({ code: 'unsupported-style', message: `Cannot read ${path}`, span })
          return []
        }
        const read = readSheet(
          [{ text: contents, offset: 0 }],
          new AuthoredFile(path, contents),
          diagnostics,
          theme,
        )
        variables = read.variables ?? variables
        return read.rules
      })
      return {
        declared,
        root: node,
        sheet: variables ? { rules, variables } : { rules },
        diagnostics,
      }
    })
    const components = [...placeComponents(layout, natives).values()]
    diagnostics.push(...sharedArrays(components), ...components.flatMap((c) => changingReads(c)))
    const module: ir.Module = {
      version: ir.IR_VERSION,
      models,
      components,
      ...(natives.length > 0 && { natives }),
      ...(requirements.length > 0 && { requirements }),
    }
    return {
      module: diagnostics.length ? empty : module,
      diagnostics: diagnostics.sort(ir.byPosition),
    }
  },
}
