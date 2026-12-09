import { MappedText, type AuthoredFile, type Origin, type Range } from '@typewing/typescript'
import ts from 'typescript'
import type { WrittenProp } from './template-tree.js'

const CONTEXT = '__typewing'

export interface VirtualModule {
  text: string
  origin: Origin
  scriptEnd: number
  /** Where each prop's expression is in `text`. */
  embedded: Map<WrittenProp, Range>
}

/**
 * One TypeScript module per component, so the checker types the template too: the script as
 * written, then every template expression inside a function that sees the script's names the way
 * a template does, with refs unwrapped.
 */
export function buildVirtualModule(
  file: AuthoredFile,
  script: Range | undefined,
  props: Iterable<WrittenProp>,
): VirtualModule {
  const text = new MappedText(file)
  const scriptEnd = script ? text.copy(script).end : 0
  const names = script ? declaredNames(file.text.slice(script.start, script.end)) : []
  const exposed = names.map((name) => `${name}: typeof ${name}`).join('; ')
  text.add(`\ndeclare const ${CONTEXT}: import('vue').ShallowUnwrapRef<{ ${exposed} }>\n`)
  text.add(`;(() => {\nlet { ${names.join(', ')} } = ${CONTEXT}\n`)

  const embedded = new Map<WrittenProp, Range>()
  for (const prop of props) {
    if (prop.kind === 'bound') {
      text.add(';(')
      embedded.set(prop, text.copy(prop.written))
      text.add(')\n')
    } else {
      text.add(';(() => {')
      embedded.set(prop, text.copy(prop.written))
      text.add('\n})\n')
    }
  }
  text.add('})\n')
  return { ...text.finish(), scriptEnd, embedded }
}

function declaredNames(script: string): string[] {
  const names: string[] = []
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
  return names
}
