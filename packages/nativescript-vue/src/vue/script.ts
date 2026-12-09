import * as ir from '@typewing/ir'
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
import { macros } from './macros.js'
import { lowerWatchEffect, lowerWatcher } from './watch.js'

export interface Script {
  props: ir.Prop[]
  events: ir.Event[]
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
  'Only imports, types, props, events, refs, computed values, watchers and functions are supported at the top of a script'
const SHARED = 'its kind would have to be one that both components know'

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
  const props: ir.Prop[] = []
  const events: ir.Event[] = []
  const declaring = statements.flatMap(macros)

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

  /** What a component is given, one prop for each property of the type `defineProps` names. */
  const declareProps = (call: ts.CallExpression, name: ts.Identifier | undefined) => {
    const [written] = call.typeArguments ?? []
    if (!written) return
    for (const property of checker.getPropertiesOfType(checker.getTypeFromTypeNode(written))) {
      const declaration = property.declarations?.[0] ?? written
      const unsupported = (message: string) =>
        refuse(context, declaration, 'unsupported-props', message)
      recover(context.diagnostics, () => {
        if (property.flags & ts.SymbolFlags.Optional) {
          throw unsupported('A prop that may be missing is not supported yet')
        }
        const type = lowerType(checker.getTypeOfSymbol(property), declaration, context)
        if (ir.holdsObjects(type)) {
          throw unsupported(`An object as a prop is not supported yet: ${SHARED}`)
        }
        props.push({ name: property.name, type, span: context.span(declaration) })
      })
    }
    bindings.declareProps(name, props)
  }

  /** `change: [value: number]` is an event that hands over one value, a number. */
  const declareEvents = (call: ts.CallExpression, name: ts.Identifier | undefined) => {
    const [written] = call.typeArguments ?? []
    if (!written) return
    for (const property of checker.getPropertiesOfType(checker.getTypeFromTypeNode(written))) {
      const declaration = property.declarations?.[0] ?? written
      const unsupported = (message: string) =>
        refuse(context, declaration, 'unsupported-events', message)
      recover(context.diagnostics, () => {
        const values = checker.getTypeOfSymbol(property)
        if (!checker.isTupleType(values)) {
          throw unsupported(
            `The values of ${property.name} are listed with their names, as in ${property.name}: [value: number], for now`,
          )
        }
        const { target } = values as ts.TupleTypeReference
        const parameters = checker
          .getTypeArguments(values as ts.TypeReference)
          .map((value, position): ir.Parameter => {
            const label = target.labeledElementDeclarations?.[position]
            const isGiven = target.elementFlags[position] === ts.ElementFlags.Required
            if (!label || !isGiven || !ts.isIdentifier(label.name)) {
              throw unsupported(
                `Each value of ${property.name} has a name and is always there, as in ${property.name}: [value: number], for now`,
              )
            }
            const type = lowerType(value, label, context)
            if (ir.holdsObjects(type)) {
              throw unsupported(`An object handed over by an event is not supported yet: ${SHARED}`)
            }
            return { name: label.name.text, type }
          })
        events.push({ name: property.name, parameters, span: context.span(declaration) })
      })
    }
    bindings.declareEvents(name, events)
  }

  const declareMacro = (call: ts.CallExpression): boolean => {
    const found = declaring.find((candidate) => candidate.call === call)
    if (!found) return false
    const name = found.name && ts.isIdentifier(found.name) ? found.name : undefined
    if (found.macro === 'defineProps') declareProps(call, name)
    if (found.macro === 'defineEmits') declareEvents(call, name)
    return true
  }

  const declareVariable = (declaration: ts.VariableDeclaration) => {
    const { name, initializer } = declaration
    if (initializer && ts.isCallExpression(initializer) && declareMacro(initializer)) return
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
    if (ts.isCallExpression(call) && declareMacro(call)) return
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
      if (isVueModule(statement.moduleSpecifier) || isComponent(statement)) return
      throw refuse(
        context,
        statement,
        'unsupported-import',
        'Only vue, nativescript-vue and components in .vue files can be imported for now',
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

  /** The type that says what the props or the events are is not a kind of object. */
  const described = new Set(
    declaring.flatMap(({ call }) => {
      const [written] = call.typeArguments ?? []
      const named = written && ts.isTypeReferenceNode(written) ? written.typeName : undefined
      return (named && checker.getSymbolAtLocation(named)?.declarations) ?? []
    }),
  )
  for (const statement of statements.filter(isType)) {
    if (!described.has(statement)) recover(context.diagnostics, () => declareType(statement))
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
          'An initial value cannot read props, state or computed values yet',
        )
      },
      emission: () => undefined,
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
    props,
    events,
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

/** `import Row from './Row.vue'`, which the template shows by that name. */
function isComponent({ importClause, moduleSpecifier }: ts.ImportDeclaration): boolean {
  const names = importClause?.name && !importClause.namedBindings && !importClause.isTypeOnly
  return (
    Boolean(names) && ts.isStringLiteral(moduleSpecifier) && moduleSpecifier.text.endsWith('.vue')
  )
}

function valueType(ref: ts.Identifier, checker: ts.TypeChecker): ts.Type {
  const type = checker.getTypeAtLocation(ref)
  const value = type.getProperty('value')
  return value ? checker.getTypeOfSymbolAtLocation(value, ref) : type
}
