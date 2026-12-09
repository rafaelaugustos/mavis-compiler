import type * as ir from '@rafaelaugusto/typewing-ir'
import type { AuthoredFile, Range } from '@rafaelaugusto/typewing-typescript'
import ts from 'typescript'
import { isVueModule } from './imports.js'
import { macros } from './macros.js'

/** What a script says before any of it is typed: enough to write its module and find its files. */
export interface Outline {
  /**
   * What the script declares at its top, which is what its template sees. A name imported from
   * anywhere but Vue is left out: until values can be imported, it is the name of a type.
   */
  names: string[]
  /** The module the script takes Vue from. A script without one has no ref to unwrap. */
  vue: string | undefined
  components: ImportedComponent[]
  props: Declared | undefined
  events: Declared | undefined
}

/** `import Name from './Name.vue'`. */
export interface ImportedComponent {
  name: string
  from: string
  span: ir.Span
}

/** What `defineProps` or `defineEmits` is given as a type: where it is written and its names. */
export interface Declared {
  type: Range
  names: string[]
}

type Members = readonly ts.TypeElement[]

const PROPS = 'Props are declared with their types, as in defineProps<{ title: string }>(), for now'
const EVENTS =
  'Events are declared with their values, as in defineEmits<{ change: [value: number] }>(), for now'

export function readOutline(
  file: AuthoredFile,
  script: Range | undefined,
  diagnostics: ir.Diagnostic[],
): Outline {
  const outline: Outline = {
    names: [],
    vue: undefined,
    components: [],
    props: undefined,
    events: undefined,
  }
  if (!script) return outline
  const source = ts.createSourceFile(
    'script.ts',
    file.text.slice(script.start, script.end),
    ts.ScriptTarget.ES2022,
    true,
  )
  const range = (node: ts.Node): Range => ({
    start: script.start + node.getStart(),
    end: script.start + node.getEnd(),
  })
  const span = (node: ts.Node) => file.span(range(node).start, range(node).end)
  const refuse = (code: string, message: string, node: ts.Node) => {
    diagnostics.push({ code, message, span: span(node) })
  }
  const add = (name: ts.Node | undefined) => {
    if (name && ts.isIdentifier(name)) outline.names.push(name.text)
  }

  /** The members of a type written in place, or of one that the script declares by name. */
  const members = (type: ts.TypeNode): Members | undefined => {
    if (ts.isTypeLiteralNode(type)) return type.members
    if (!ts.isTypeReferenceNode(type) || type.typeArguments || !ts.isIdentifier(type.typeName)) {
      return undefined
    }
    const { text } = type.typeName
    for (const statement of source.statements) {
      if (ts.isInterfaceDeclaration(statement) && statement.name.text === text) {
        return statement.heritageClauses ? undefined : statement.members
      }
      if (ts.isTypeAliasDeclaration(statement) && statement.name.text === text) {
        return members(statement.type)
      }
    }
    return undefined
  }

  /** A prop is a name that the template reads. An event may be any text, as in 'item-removed'. */
  const declared = (call: ts.CallExpression, isQuoted: boolean): Declared | undefined => {
    const [type] = call.typeArguments ?? []
    const found = type && call.arguments.length === 0 ? members(type) : undefined
    const names = found?.map((member) => {
      const name = ts.isPropertySignature(member) ? member.name : undefined
      const isNamed = name && (ts.isIdentifier(name) || (isQuoted && ts.isStringLiteral(name)))
      return isNamed ? name.text : undefined
    })
    if (!type || !names || names.includes(undefined)) return undefined
    return { type: range(type), names: names.filter((name) => name !== undefined) }
  }

  const importing = (statement: ts.ImportDeclaration) => {
    const { moduleSpecifier: from, importClause: clause } = statement
    if (isVueModule(from)) outline.vue ??= from.text
    if (!clause || clause.isTypeOnly) return
    add(clause.name)
    if (clause.name && ts.isStringLiteral(from) && from.text.endsWith('.vue')) {
      outline.components.push({ name: clause.name.text, from: from.text, span: span(statement) })
    }
    const bindings = clause.namedBindings
    if (!isVueModule(from)) return
    if (bindings && ts.isNamespaceImport(bindings)) add(bindings.name)
    if (bindings && ts.isNamedImports(bindings)) {
      bindings.elements
        .filter((element) => !element.isTypeOnly)
        .forEach((element) => add(element.name))
    }
  }

  for (const statement of source.statements) {
    if (ts.isVariableStatement(statement)) {
      statement.declarationList.declarations.forEach((declaration) => add(declaration.name))
    } else if (ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) {
      add(statement.name)
    } else if (ts.isImportDeclaration(statement)) {
      importing(statement)
    }
    for (const { macro, call, name } of macros(statement)) {
      if (macro === 'withDefaults') {
        refuse('unsupported-props', 'Props with a value of their own are not supported yet', call)
      } else if (name && !ts.isIdentifier(name)) {
        const example = macro === 'defineProps' ? 'props' : 'emit'
        refuse(
          macro === 'defineProps' ? 'unsupported-props' : 'unsupported-events',
          `What ${macro} gives is kept under one name, as in const ${example} = ${macro}<…>(), for now`,
          name,
        )
      } else if (macro === 'defineProps') {
        outline.props = declared(call, false)
        if (!outline.props) refuse('unsupported-props', PROPS, call)
      } else {
        outline.events = declared(call, true)
        if (!outline.events) refuse('unsupported-events', EVENTS, call)
      }
    }
  }
  for (const name of outline.props?.names ?? []) {
    if (!outline.names.includes(name)) continue
    diagnostics.push({
      code: 'duplicate-name',
      message: `${name} is a prop and something that the script declares, and a template could mean either`,
      span: file.span(outline.props!.type.start, outline.props!.type.end),
    })
  }
  return outline
}
