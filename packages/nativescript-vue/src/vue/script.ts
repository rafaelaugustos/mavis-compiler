import type * as ir from '@typewing/ir'
import {
  conform,
  declareLocal,
  getterResult,
  isEffect,
  lowerBody,
  lowerExpression,
  lowerType,
  recover,
  refuse,
  supportedType,
  type Context,
  type Signature,
} from '@typewing/typescript'
import ts from 'typescript'
import type { ComponentBindings } from './bindings.js'
import { importedFromVue, isVueModule } from './imports.js'
import { lowerWatchEffect, lowerWatcher } from './watch.js'

export interface Script {
  models: ir.Model[]
  state: ir.State[]
  computed: ir.Computed[]
  functions: ir.FunctionDeclaration[]
  watchers: ir.Watcher[]
  effects: ir.Effect[]
}

type FunctionNode = ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction
type TypeDeclaration = ts.InterfaceDeclaration | ts.TypeAliasDeclaration

/** A model, declared before the types of its fields are read, since they may be models too. */
interface PendingModel {
  model: ir.Model
  type: ts.Type
  declaration: ts.Node
}

/** A ref or a computed value, declared before the expression it was called with is read. */
interface PendingValue {
  name: ts.Identifier
  type: ir.Type
  call: ts.CallExpression
  declaration: ts.Node
}

interface PendingFunction {
  signature: Signature
  node: FunctionNode
  body: ts.ConciseBody
  declaration: ts.Node
}

const TOP_LEVEL =
  'Only imports from vue, types, refs, computed values, watchers and functions are supported at the top of a script'

export function lowerScript(
  statements: readonly ts.Statement[],
  bindings: ComponentBindings,
  context: Context,
): Script {
  const { checker } = context
  const models: PendingModel[] = []
  const states: PendingValue[] = []
  const computed: PendingValue[] = []
  const functions: PendingFunction[] = []
  const watchers: ts.CallExpression[] = []
  const effects: ts.CallExpression[] = []

  const declareModel = (name: string, owner: ts.Node, type: ts.Type, declaration: ts.Node) => {
    if (context.models.named(name)) {
      throw refuse(
        context,
        declaration,
        'unsupported-type',
        `Two kinds of object are named ${name}`,
      )
    }
    const model: ir.Model = { name, fields: [], span: context.span(declaration) }
    context.models.declare(owner, type, model)
    models.push({ model, type, declaration })
  }

  const declareType = (statement: TypeDeclaration) => {
    const unsupported = (message: string) =>
      refuse(context, statement.name, 'unsupported-type', message)
    if (statement.typeParameters) throw unsupported('Generic types are not supported yet')
    const type = checker.getTypeAtLocation(statement.name)
    if (ts.isTypeAliasDeclaration(statement)) {
      if (ts.isTypeLiteralNode(statement.type)) {
        declareModel(statement.name.text, statement.type, type, statement)
      }
      return
    }
    if (statement.heritageClauses) {
      throw unsupported('An interface that extends another is not supported yet')
    }
    declareModel(statement.name.text, statement, type, statement)
  }

  /** `ref({ … })` with no type written: its object is a model named after the ref. */
  const declareShape = (name: ts.Identifier, call: ts.CallExpression, type: ts.Type) => {
    const [literal] = call.arguments
    const properties = checker.getPropertiesOfType(type)
    const isOwn =
      literal &&
      ts.isObjectLiteralExpression(literal) &&
      properties.length > 0 &&
      properties.every((property) => property.declarations?.[0]?.parent === literal)
    if (!isOwn) return
    declareModel(name.text.charAt(0).toUpperCase() + name.text.slice(1), literal, type, literal)
  }

  const resultOf = (node: FunctionNode, name: ts.Identifier): ir.Type | undefined => {
    const signature = checker.getSignatureFromDeclaration(node)
    const returned = signature && checker.getReturnTypeOfSignature(signature)
    if (!returned || returned.flags & ts.TypeFlags.Void) return undefined
    if (node.body && !ts.isBlock(node.body) && isEffect(node.body)) return undefined
    return lowerType(returned, name, context)
  }

  const declareFunction = (name: ts.Identifier, node: FunctionNode, declaration: ts.Node) => {
    const isAsync = node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)
    if (!node.body || node.asteriskToken || isAsync || node.typeParameters) {
      throw refuse(
        context,
        declaration,
        'unsupported-function',
        'Async functions, generators and generic functions are not supported yet',
      )
    }
    const parameters = node.parameters.map((parameter): ir.Parameter => {
      const written = parameter.name
      const isPlain =
        !parameter.initializer && !parameter.questionToken && !parameter.dotDotDotToken
      if (!ts.isIdentifier(written) || !isPlain) {
        throw refuse(
          context,
          parameter,
          'unsupported-function',
          'A parameter is a name with a type, always given, for now',
        )
      }
      return {
        name: written.text,
        type: lowerType(checker.getTypeAtLocation(written), written, context),
      }
    })
    const signature = { name: name.text, parameters, result: resultOf(node, name) }
    bindings.declareFunction(name, signature)
    functions.push({ signature, node, body: node.body, declaration })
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
      ? importedFromVue(initializer.expression, checker)
      : undefined
    if (!ts.isCallExpression(initializer) || (called !== 'ref' && called !== 'computed')) {
      throw refuse(context, declaration, 'unsupported-declaration', TOP_LEVEL)
    }
    if (called === 'ref' && initializer.arguments.length !== 1) {
      throw refuse(context, initializer, 'unsupported-state', 'A ref needs one initial value')
    }
    const held = valueType(name, checker)
    if (called === 'ref' && !supportedType(held, context)) declareShape(name, initializer, held)
    const type = lowerType(held, name, context)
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
    const called = ts.isCallExpression(call) ? importedFromVue(call.expression, checker) : undefined
    const calls = called === 'watch' ? watchers : called === 'watchEffect' ? effects : undefined
    if (!calls || !ts.isCallExpression(call)) {
      throw refuse(context, statement, 'unsupported-declaration', TOP_LEVEL)
    }
    calls.push(call)
  }

  const isType = (statement: ts.Statement): statement is TypeDeclaration =>
    ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)

  const declare = (statement: ts.Statement) => {
    if (isType(statement)) return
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

  for (const statement of statements.filter(isType)) {
    recover(context.diagnostics, () => declareType(statement))
  }
  for (const statement of statements) recover(context.diagnostics, () => declare(statement))

  const fields = ({ type, declaration }: PendingModel): ir.Field[] =>
    checker.getPropertiesOfType(type).flatMap((property) => {
      const written = property.declarations?.[0] ?? declaration
      const unsupported = (message: string) => refuse(context, written, 'unsupported-type', message)
      const field = (): ir.Field => {
        if (property.flags & ts.SymbolFlags.Optional) {
          throw unsupported('A field that may be missing is not supported yet')
        }
        if (!(property.flags & ts.SymbolFlags.Property)) {
          throw unsupported('An object can only hold values in its fields for now')
        }
        const type = lowerType(checker.getTypeOfSymbol(property), written, context)
        return { name: property.name, type }
      }
      return recover(context.diagnostics, () => [field()]) ?? []
    })

  for (const pending of models) pending.model.fields = fields(pending)

  const initially: Context = {
    ...context,
    bindings: {
      function(node) {
        if (!bindings.function(node)) return undefined
        throw refuse(
          context,
          node,
          'unsupported-initializer',
          'An initial value cannot call a function of the component yet',
        )
      },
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

  const initial = ({ call, type }: PendingValue): ir.Expression => {
    const [value] = call.arguments
    if (!value) throw refuse(context, call, 'unsupported-state', 'A ref needs one initial value')
    return conform(lowerExpression(value, initially), type, value, context)
  }

  const derived = ({ call, type }: PendingValue): ir.Expression => {
    const result = call.arguments.length === 1 ? getterResult(call.arguments[0]) : undefined
    if (result) return conform(lowerExpression(result, context), type, result, context)
    throw refuse(
      context,
      call,
      'unsupported-computed',
      'A computed value has to be a function that only returns an expression, for now',
    )
  }

  const declared = ({ signature, node, body, declaration }: PendingFunction) => {
    node.parameters.forEach((parameter, position) => {
      const type = signature.parameters[position]?.type
      if (type && ts.isIdentifier(parameter.name)) declareLocal(context, parameter.name, type)
    })
    return {
      ...signature,
      body: lowerBody(body, { ...context, result: signature.result }),
      span: context.span(declaration),
    }
  }

  return {
    models: models.map(({ model }) => model),
    state: states.flatMap(
      (pending) =>
        recover(context.diagnostics, () => [
          {
            name: pending.name.text,
            type: pending.type,
            initial: initial(pending),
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
    functions: functions.map(declared),
    watchers: watchers.flatMap(
      (call) => recover(context.diagnostics, () => [lowerWatcher(call, bindings, context)]) ?? [],
    ),
    effects: effects.flatMap(
      (call) =>
        recover(context.diagnostics, () => [lowerWatchEffect(call, bindings, context)]) ?? [],
    ),
  }
}

function valueType(ref: ts.Identifier, checker: ts.TypeChecker): ts.Type {
  const type = checker.getTypeAtLocation(ref)
  const value = type.getProperty('value')
  return value ? checker.getTypeOfSymbolAtLocation(value, ref) : type
}
