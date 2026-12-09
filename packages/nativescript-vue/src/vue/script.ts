import type * as ir from '@typewing/ir'
import {
  lowerBody,
  lowerExpression,
  lowerType,
  recover,
  refuse,
  type Context,
} from '@typewing/typescript'
import ts from 'typescript'
import type { ComponentBindings } from './bindings.js'

export interface Script {
  state: ir.State[]
  functions: ir.FunctionDeclaration[]
}

type FunctionNode = ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction

interface PendingState {
  name: ts.Identifier
  type: ir.Type
  initial: ts.Expression
  declaration: ts.Node
}

interface PendingFunction {
  name: ts.Identifier
  body: ts.ConciseBody
  declaration: ts.Node
}

const TOP_LEVEL = 'Only imports from vue, refs and functions are supported at the top of a script'

export function lowerScript(
  statements: readonly ts.Statement[],
  bindings: ComponentBindings,
  context: Context,
): Script {
  const states: PendingState[] = []
  const functions: PendingFunction[] = []

  const declareFunction = (name: ts.Identifier, node: FunctionNode, declaration: ts.Node) => {
    const isAsync = node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)
    if (!node.body || node.parameters.length > 0 || node.asteriskToken || isAsync) {
      throw refuse(
        context,
        declaration,
        'unsupported-function',
        'Functions with parameters, async functions and generators are not supported yet',
      )
    }
    bindings.declareFunction(name)
    functions.push({ name, body: node.body, declaration })
  }

  const declareVariable = (declaration: ts.VariableDeclaration) => {
    const { name, initializer } = declaration
    if (!ts.isIdentifier(name) || !initializer) {
      throw refuse(context, declaration, 'unsupported-declaration', TOP_LEVEL)
    }
    if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) {
      return declareFunction(name, initializer, declaration)
    }
    const isRef =
      ts.isCallExpression(initializer) &&
      importedFromVue(initializer.expression, context.checker) === 'ref'
    if (!isRef) throw refuse(context, declaration, 'unsupported-declaration', TOP_LEVEL)
    const [initial] = initializer.arguments
    if (!initial || initializer.arguments.length > 1) {
      throw refuse(context, initializer, 'unsupported-state', 'A ref needs one initial value')
    }
    const type = lowerType(valueType(name, context.checker), name, context)
    bindings.declareState(name, type)
    states.push({ name, type, initial, declaration })
  }

  const declare = (statement: ts.Statement) => {
    if (ts.isImportDeclaration(statement)) {
      const source = statement.moduleSpecifier
      if (ts.isStringLiteral(source) && source.text === 'vue') return
      throw refuse(context, statement, 'unsupported-import', 'Only vue can be imported for now')
    }
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      return declareFunction(statement.name, statement, statement)
    }
    if (ts.isVariableStatement(statement) && statement.declarationList.flags & ts.NodeFlags.Const) {
      for (const declaration of statement.declarationList.declarations) {
        recover(context.diagnostics, () => declareVariable(declaration))
      }
      return
    }
    throw refuse(context, statement, 'unsupported-declaration', TOP_LEVEL)
  }

  for (const statement of statements) recover(context.diagnostics, () => declare(statement))

  const initially: Context = {
    ...context,
    bindings: {
      function: (node) => bindings.function(node),
      state(node) {
        if (!bindings.state(node)) return undefined
        throw refuse(
          context,
          node,
          'unsupported-initializer',
          'An initial value cannot read other state yet',
        )
      },
    },
  }

  return {
    state: states.flatMap(
      ({ name, type, initial, declaration }) =>
        recover(context.diagnostics, () => [
          {
            name: name.text,
            type,
            initial: lowerExpression(initial, initially),
            span: context.span(declaration),
          },
        ]) ?? [],
    ),
    functions: functions.map(({ name, body, declaration }) => ({
      name: name.text,
      body: lowerBody(body, context),
      span: context.span(declaration),
    })),
  }
}

function valueType(ref: ts.Identifier, checker: ts.TypeChecker): ts.Type {
  const type = checker.getTypeAtLocation(ref)
  const value = type.getProperty('value')
  return value ? checker.getTypeOfSymbolAtLocation(value, ref) : type
}

function importedFromVue(node: ts.Expression, checker: ts.TypeChecker): string | undefined {
  const specifier = checker.getSymbolAtLocation(node)?.declarations?.[0]
  if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
  const source = specifier.parent.parent.parent.moduleSpecifier
  if (!ts.isStringLiteral(source) || source.text !== 'vue') return undefined
  return (specifier.propertyName ?? specifier.name).text
}
