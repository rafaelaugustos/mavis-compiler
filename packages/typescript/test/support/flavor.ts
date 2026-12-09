import type * as ir from '@typewing/ir'
import ts from 'typescript'
import {
  AuthoredFile,
  createProject,
  lowerBody,
  lowerExpression,
  lowerType,
  MappedText,
  recover,
  typeErrors,
  type Context,
} from '../../src/index.js'

const PATH = '/typewing/module.ts'

export interface Lowered {
  state: ir.State[]
  functions: ir.FunctionDeclaration[]
  diagnostics: ir.Diagnostic[]
}

/** A framework for the tests alone: every top-level `let` is state, read and written by name. */
export function lower(source: string): Lowered {
  const mapped = new MappedText(new AuthoredFile('module.ts', source))
  mapped.copy({ start: 0, end: source.length })
  mapped.add('\nexport {}\n')
  const { text, origin } = mapped.finish()
  const project = createProject([{ path: PATH, text }])
  const file = project.program.getSourceFile(PATH)!
  const symbol = (node: ts.Node) => project.checker.getSymbolAtLocation(node)

  const states = new Map<ts.Symbol | undefined, ir.StateReference>()
  const functions = new Map<ts.Symbol | undefined, string>()
  const context: Context = {
    checker: project.checker,
    bindings: {
      read: (node) => states.get(symbol(node)),
      function: (node) => functions.get(symbol(node)),
    },
    locals: new Map(),
    diagnostics: typeErrors(project, file, (range) => origin.locate(range)!),
    span: (node) => origin.locate({ start: node.getStart(), end: node.getEnd() })!,
  }

  const variables = file.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
  const declarations = file.statements.filter(ts.isFunctionDeclaration)
  for (const { name } of variables) {
    recover(context.diagnostics, () => {
      const type = lowerType(project.checker.getTypeAtLocation(name), name, context)
      states.set(symbol(name), { kind: 'state', name: name.getText(), type })
    })
  }
  for (const { name } of declarations) functions.set(symbol(name!), name!.text)

  return {
    state: variables.flatMap((variable) => {
      const reference = states.get(symbol(variable.name))
      const initial =
        reference &&
        recover(context.diagnostics, () => lowerExpression(variable.initializer!, context))
      return initial
        ? [{ name: reference.name, type: reference.type, initial, span: context.span(variable) }]
        : []
    }),
    functions: declarations.map((declaration) => ({
      name: declaration.name!.text,
      body: lowerBody(declaration.body!, context),
      span: context.span(declaration),
    })),
    diagnostics: context.diagnostics,
  }
}
