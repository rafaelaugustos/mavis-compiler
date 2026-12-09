import { MappedText, type AuthoredFile, type Origin, type Range } from '@typewing/typescript'
import ts from 'typescript'
import { isVueModule } from './imports.js'
import type { TemplateNode } from './template-tree.js'

const CONTEXT = '__typewing'
const EACH = '__typewingEach'

const PRELUDE = `
declare function ${EACH}<T>(source: readonly T[]): [T, number][]
declare function ${EACH}(source: number): [number, number][]
declare function ${EACH}(source: unknown): [unknown, number][]
`

export interface VirtualModule {
  text: string
  origin: Origin
  scriptEnd: number
  /** Where each range that the template was written in is in `text`. */
  embedded: Map<Range, Range>
}

/**
 * One TypeScript module per component, so the checker types the template too: the script as
 * written, then every template expression inside a function that sees the script's names the way
 * a template does, with refs unwrapped, and a `v-for` as the loop that binds its names.
 */
export function buildVirtualModule(
  file: AuthoredFile,
  script: Range | undefined,
  template: TemplateNode,
): VirtualModule {
  const text = new MappedText(file)
  const scriptEnd = script ? text.copy(script).end : 0
  const { names, vue } = outline(script ? file.text.slice(script.start, script.end) : '')
  const exposed = `{ ${names.map((name) => `${name}: typeof ${name}`).join('; ')} }`
  const unwrapped = vue ? `import('${vue}').ShallowUnwrapRef<${exposed}>` : exposed
  text.add(`\ndeclare const ${CONTEXT}: ${unwrapped}`)
  text.add(PRELUDE)
  text.add(`;(() => {\nlet { ${names.join(', ')} } = ${CONTEXT}\n`)

  const embedded = new Map<Range, Range>()
  const embed = (before: string, written: Range, after: string) => {
    text.add(before)
    embedded.set(written, text.copy(written))
    text.add(after)
  }

  const write = (node: TemplateNode): void => {
    if (node.kind === 'element') {
      for (const prop of node.props) {
        if (prop.kind === 'event') embed(';(() => {', prop.written, '\n})\n')
        else if (prop.kind !== 'static') embed(';(', prop.written, ')\n')
      }
      node.children.forEach(write)
    } else if (node.kind === 'condition') {
      for (const branch of node.branches) {
        if (branch.condition) embed(';(', branch.condition, ')\n')
        branch.body.forEach(write)
      }
    } else {
      embed('for (const [', node.item, '')
      if (node.index) embed(', ', node.index, '')
      embed(`] of ${EACH}(`, node.source, ')) {\n')
      if (node.key) embed(';(', node.key, ')\n')
      node.body.forEach(write)
      text.add('}\n')
    }
  }

  write(template)
  text.add('})\n')
  return { ...text.finish(), scriptEnd, embedded }
}

interface Outline {
  /** What the script declares at its top, which is what its template sees. */
  names: string[]
  /** The module the script takes Vue from. A script without one has no ref to unwrap. */
  vue: string | undefined
}

function outline(script: string): Outline {
  const names: string[] = []
  let vue: string | undefined
  const add = (name: ts.Node | undefined) => {
    if (name && ts.isIdentifier(name)) names.push(name.text)
  }
  for (const statement of ts.createSourceFile('script.ts', script, ts.ScriptTarget.ES2022)
    .statements) {
    if (ts.isVariableStatement(statement)) {
      statement.declarationList.declarations.forEach((declaration) => add(declaration.name))
    } else if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) {
      add(statement.name)
    } else if (ts.isImportDeclaration(statement)) {
      if (isVueModule(statement.moduleSpecifier)) vue ??= statement.moduleSpecifier.text
      const clause = statement.importClause
      if (!clause || clause.isTypeOnly) continue
      add(clause.name)
      const bindings = clause.namedBindings
      if (bindings && ts.isNamespaceImport(bindings)) add(bindings.name)
      if (bindings && ts.isNamedImports(bindings)) {
        bindings.elements
          .filter((element) => !element.isTypeOnly)
          .forEach((element) => add(element.name))
      }
    }
  }
  return { names, vue }
}
