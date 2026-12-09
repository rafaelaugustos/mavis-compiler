import type * as ir from '@typewing/ir'
import {
  getterResult,
  lowerBody,
  lowerExpression,
  lowerType,
  recover,
  refuse,
  type Context,
} from '@typewing/typescript'
import ts from 'typescript'
import type { ComponentBindings } from './bindings.js'
import { importedFromVue, isVueModule } from './imports.js'
import { lowerWatcher } from './watch.js'

export interface Script {
  state: ir.State[]
  computed: ir.Computed[]
  functions: ir.FunctionDeclaration[]
  watchers: ir.Watcher[]
}

type FunctionNode = ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction

/** A ref or a computed value, declared before the expression it was called with is read. */
interface PendingValue {
  name: ts.Identifier
  type: ir.Type
  call: ts.CallExpression
  declaration: ts.Node
}

interface PendingFunction {
  name: ts.Identifier
  body: ts.ConciseBody
  declaration: ts.Node
}

const TOP_LEVEL =
  'Only imports from vue, refs, computed values, watchers and functions are supported at the top of a script'

export function lowerScript(
  statements: readonly ts.Statement[],
  bindings: ComponentBindings,
  context: Context,
): Script {
  const states: PendingValue[] = []
  const computed: PendingValue[] = []
  const functions: PendingFunction[] = []
  const watchers: ts.CallExpression[] = []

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
    const called = ts.isCallExpression(initializer)
      ? importedFromVue(initializer.expression, context.checker)
      : undefined
    if (!ts.isCallExpression(initializer) || (called !== 'ref' && called !== 'computed')) {
      throw refuse(context, declaration, 'unsupported-declaration', TOP_LEVEL)
    }
    if (called === 'ref' && initializer.arguments.length !== 1) {
      throw refuse(context, initializer, 'unsupported-state', 'A ref needs one initial value')
    }
    const type = lowerType(valueType(name, context.checker), name, context)
    const pending = { name, type, call: initializer, declaration }
    if (called === 'ref') {
      bindings.declareState(name, type)
      states.push(pending)
    } else {
      bindings.declareComputed(name, type)
      computed.push(pending)
    }
  }

  const declareEffect = (statement: ts.ExpressionStatement) => {
    const call = statement.expression
    const called = ts.isCallExpression(call)
      ? importedFromVue(call.expression, context.checker)
      : undefined
    if (ts.isCallExpression(call) && called === 'watch') {
      watchers.push(call)
      return
    }
    if (called === 'watchEffect') {
      throw refuse(
        context,
        statement,
        'unsupported-watch',
        'watchEffect is not supported yet: say what to watch with watch',
      )
    }
    throw refuse(context, statement, 'unsupported-declaration', TOP_LEVEL)
  }

  const declare = (statement: ts.Statement) => {
    if (ts.isImportDeclaration(statement)) {
      if (isVueModule(statement.moduleSpecifier)) return
      throw refuse(
        context,
        statement,
        'unsupported-import',
        'Only vue and nativescript-vue can be imported for now',
      )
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
    if (ts.isExpressionStatement(statement)) return declareEffect(statement)
    throw refuse(context, statement, 'unsupported-declaration', TOP_LEVEL)
  }

  for (const statement of statements) recover(context.diagnostics, () => declare(statement))

  const initially: Context = {
    ...context,
    bindings: {
      function: (node) => bindings.function(node),
      read(node) {
        if (!bindings.read(node)) return undefined
        throw refuse(
          context,
          node,
          'unsupported-initializer',
          'An initial value cannot read state or computed values yet',
        )
      },
    },
  }

  const derived = ({ call }: PendingValue): ir.Expression => {
    const result = call.arguments.length === 1 ? getterResult(call.arguments[0]) : undefined
    if (result) return lowerExpression(result, context)
    throw refuse(
      context,
      call,
      'unsupported-computed',
      'A computed value has to be a function that only returns an expression, for now',
    )
  }

  return {
    state: states.flatMap(
      (pending) =>
        recover(context.diagnostics, () => [
          {
            name: pending.name.text,
            type: pending.type,
            initial: lowerExpression(pending.call.arguments[0]!, initially),
            span: context.span(pending.declaration),
          },
        ]) ?? [],
    ),
    computed: computed.flatMap(
      (pending) =>
        recover(context.diagnostics, () => [
          {
            name: pending.name.text,
            type: pending.type,
            value: derived(pending),
            span: context.span(pending.declaration),
          },
        ]) ?? [],
    ),
    functions: functions.map(({ name, body, declaration }) => ({
      name: name.text,
      body: lowerBody(body, context),
      span: context.span(declaration),
    })),
    watchers: watchers.flatMap(
      (call) => recover(context.diagnostics, () => [lowerWatcher(call, bindings, context)]) ?? [],
    ),
  }
}

function valueType(ref: ts.Identifier, checker: ts.TypeChecker): ts.Type {
  const type = checker.getTypeAtLocation(ref)
  const value = type.getProperty('value')
  return value ? checker.getTypeOfSymbolAtLocation(value, ref) : type
}
