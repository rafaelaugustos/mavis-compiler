import * as ir from '@rafaelaugusto/typewing-ir'
import ts from 'typescript'
import { recover } from '../refusal.js'
import { declareLocal, refuse, type Context, type Emission } from './context.js'
import {
  IN_PLACE,
  lowerArguments,
  lowerCondition,
  lowerExpression,
  literalArrayLength,
} from './expression.js'
import { lowerRequest } from './http.js'
import { conform, lowerType } from './type.js'

const assignments = new Map<ts.SyntaxKind, ir.AssignmentOperator>([
  [ts.SyntaxKind.EqualsToken, '='],
  [ts.SyntaxKind.PlusEqualsToken, '+='],
  [ts.SyntaxKind.MinusEqualsToken, '-='],
  [ts.SyntaxKind.AsteriskEqualsToken, '*='],
  [ts.SyntaxKind.SlashEqualsToken, '/='],
])

const steps = new Map<ts.SyntaxKind, ir.AssignmentOperator>([
  [ts.SyntaxKind.PlusPlusToken, '+='],
  [ts.SyntaxKind.MinusMinusToken, '-='],
])

export function lowerBody(body: ts.ConciseBody, context: Context): ir.Statement[] {
  if (ts.isBlock(body)) return lowerStatements(body.statements, context)
  const only = () => (context.result ? giveBack(body, body, context) : lowerEffect(body, context))
  return recover(context.diagnostics, () => [only()]) ?? []
}

/** Whether an expression is written for what it changes, whatever value it also has. */
export function isEffect(node: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(node)) return isEffect(node.expression)
  if (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) {
    return steps.has(node.operator)
  }
  if (ts.isBinaryExpression(node)) return isAssignment(node.operatorToken.kind)
  return ts.isCallExpression(node) && inPlace(node.expression) !== undefined
}

function lowerStatements(statements: readonly ts.Statement[], context: Context): ir.Statement[] {
  return statements.flatMap(
    (statement) => recover(context.diagnostics, () => lowerStatement(statement, context)) ?? [],
  )
}

function lowerStatement(node: ts.Statement, context: Context): ir.Statement[] {
  if (ts.isVariableStatement(node)) return lowerVariables(node, context)
  if (ts.isExpressionStatement(node)) return [lowerEffect(node.expression, context)]
  if (ts.isForStatement(node)) return [countedLoop(node, context)]
  if (ts.isIfStatement(node)) return [lowerIf(node, context)]
  if (ts.isReturnStatement(node)) {
    if (node.expression) return [giveBack(node.expression, node, context)]
    return [{ kind: 'return', value: undefined, span: context.span(node) }]
  }
  throw unsupported(node, context)
}

function countedLoop(node: ts.ForStatement, outer: Context): ir.CountedLoop {
  const context: Context = {
    ...outer,
    locals: new Map(outer.locals),
    variables: new Map(outer.variables),
    checkedIndex: undefined,
  }
  const { initializer, condition, incrementor } = node
  const decl =
    initializer &&
    ts.isVariableDeclarationList(initializer) &&
    initializer.flags & ts.NodeFlags.Let &&
    initializer.declarations.length === 1
      ? initializer.declarations[0]
      : undefined
  if (!decl || !ts.isIdentifier(decl.name) || !condition || !incrementor) {
    throw refuse(
      context,
      node,
      'unsupported-loop',
      'Use a counted for loop with one let counter, condition and step',
    )
  }
  const variable = lowerVariable(decl, context)
  const step = lowerEffect(incrementor, context)
  if (
    !ir.isNumeric(variable.type) ||
    step.kind !== 'assign' ||
    step.target.kind !== 'local' ||
    step.target.name !== variable.name
  )
    throw refuse(
      context,
      incrementor,
      'unsupported-loop',
      'The step must update the numeric loop counter',
    )
  if (variable.value.kind === 'literal' && variable.value.value === 0) {
    context.checkedIndex = checkedLoopIndex(
      decl.name,
      condition,
      incrementor,
      node.statement,
      context,
    )
  }
  const body = lowerStatements(
    ts.isBlock(node.statement) ? node.statement.statements : [node.statement],
    context,
  )
  return {
    kind: 'loop',
    variable,
    condition: lowerCondition(condition, context),
    step,
    body,
    span: context.span(node),
  }
}

/** The counter ranges from zero to a fixed local array's length, one item at a time. */
function checkedLoopIndex(
  counter: ts.Identifier,
  condition: ts.Expression,
  step: ts.Expression,
  body: ts.Statement,
  context: Context,
): Context['checkedIndex'] {
  if (
    !(ts.isPostfixUnaryExpression(step) || ts.isPrefixUnaryExpression(step)) ||
    step.operator !== ts.SyntaxKind.PlusPlusToken ||
    !ts.isBinaryExpression(condition) ||
    condition.operatorToken.kind !== ts.SyntaxKind.LessThanToken ||
    !ts.isPropertyAccessExpression(condition.right) ||
    condition.right.name.text !== 'length' ||
    !ts.isIdentifier(condition.right.expression)
  )
    return undefined
  const index = context.checker.getSymbolAtLocation(counter)
  const array = context.checker.getSymbolAtLocation(condition.right.expression)
  if (
    !index ||
    !array ||
    context.checker.getSymbolAtLocation(condition.left) !== index ||
    literalArrayLength(array, context) === undefined
  )
    return undefined
  function changesIndex(n: ts.Node): boolean {
    if (ts.isIdentifier(n) && context.checker.getSymbolAtLocation(n) === index) {
      let operand: ts.Node = n
      while (ts.isParenthesizedExpression(operand.parent)) operand = operand.parent
      const parent = operand.parent
      if (
        ((ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent)) &&
          steps.has(parent.operator)) ||
        (ts.isBinaryExpression(parent) &&
          parent.left === operand &&
          isAssignment(parent.operatorToken.kind))
      )
        return true
    }
    return ts.forEachChild(n, (child) => changesIndex(child) || undefined) ?? false
  }
  return changesIndex(body) ? undefined : { index, array }
}

function lowerVariables(node: ts.VariableStatement, context: Context): ir.Statement[] {
  const list = node.declarationList
  const declares = list.flags & ts.NodeFlags.BlockScoped
  if (declares !== ts.NodeFlags.Let && declares !== ts.NodeFlags.Const) {
    throw refuse(
      context,
      node,
      'unsupported-statement',
      'A variable is declared with const or let, for now',
    )
  }
  return list.declarations.flatMap(
    (declaration) =>
      recover(context.diagnostics, () => [lowerVariable(declaration, context)]) ?? [],
  )
}

/** The variable is in reach only after its value is read, which cannot name it. */
function lowerVariable(node: ts.VariableDeclaration, context: Context): ir.Let {
  const { name, initializer } = node
  if (!ts.isIdentifier(name) || !initializer) {
    throw refuse(
      context,
      node,
      'unsupported-statement',
      'A variable is one name with a first value, for now',
    )
  }
  const type = lowerType(context.checker.getTypeAtLocation(name), name, context)
  const declared: ir.Let = {
    kind: 'let',
    name: name.text,
    type,
    value: conform(lowerExpression(initializer, context), type, initializer, context),
    mutable: false,
    span: context.span(node),
  }
  declareLocal(context, name, type)
  const symbol = context.checker.getSymbolAtLocation(name)
  if (symbol) context.variables.set(symbol, declared)
  return declared
}

function giveBack(value: ts.Expression, node: ts.Node, context: Context): ir.Return {
  if (!context.result) {
    throw refuse(
      context,
      node,
      'unsupported-statement',
      'Only a function that gives a result can return a value',
    )
  }
  return {
    kind: 'return',
    value: conform(lowerExpression(value, context), context.result, value, context),
    span: context.span(node),
  }
}

function lowerIf(node: ts.IfStatement, context: Context): ir.If {
  const branch = (statement: ts.Statement | undefined) => {
    if (!statement) return []
    return lowerStatements(ts.isBlock(statement) ? statement.statements : [statement], context)
  }
  const then = branch(node.thenStatement)
  const otherwise = branch(node.elseStatement)
  return {
    kind: 'if',
    condition: lowerCondition(node.expression, context),
    then,
    else: otherwise,
    span: context.span(node),
  }
}

function lowerEffect(node: ts.Expression, context: Context): ir.Statement {
  if (ts.isParenthesizedExpression(node)) return lowerEffect(node.expression, context)
  if (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) {
    const operator = steps.get(node.operator)
    if (operator) {
      const one: ir.Literal = { kind: 'literal', value: 1, type: { kind: 'double' } }
      return assign(lowerPlace(node.operand, context), operator, one, node, context)
    }
  }
  if (ts.isBinaryExpression(node) && isAssignment(node.operatorToken.kind)) {
    const operator = assignments.get(node.operatorToken.kind)
    if (operator) {
      const place = lowerPlace(node.left, context)
      const value = lowerExpression(node.right, context)
      const given = operator === '=' ? conform(value, place.type, node.right, context) : value
      return assign(place, operator, given, node, context)
    }
    throw refuse(
      context,
      node.operatorToken,
      'unsupported-operator',
      `The operator ${node.operatorToken.getText()} is not supported yet`,
    )
  }
  if (ts.isCallExpression(node)) {
    const request = lowerRequest(node, context)
    if (request) return request
    const update = context.bindings.update?.(node, context)
    if (update) return update
    const changed = lowerInPlace(node, context)
    if (changed) return changed
    const raised = context.bindings.emission(node)
    if (raised) return lowerEmission(raised, node, context)
    const called = context.bindings.function(node.expression)
    if (called) {
      return {
        kind: 'call',
        function: called.name,
        arguments: lowerArguments(node, called, context),
        span: context.span(node),
      }
    }
    refuseCall(node, context)
  }
  throw unsupported(node, context)
}

/** A call that cannot be made is refused for what is wrong with it, as it is anywhere else. */
function refuseCall(node: ts.CallExpression, context: Context): void {
  lowerExpression(node, context)
}

function lowerEmission({ event, values }: Emission, node: ts.Node, context: Context): ir.Emit {
  return {
    kind: 'emit',
    event: event.name,
    arguments: event.parameters.flatMap(({ type }, position) => {
      const value = values[position]
      return value ? [conform(lowerExpression(value, context), type, value, context)] : []
    }),
    span: context.span(node),
  }
}

function inPlace(callee: ts.Expression): ts.PropertyAccessExpression | undefined {
  const isMethod = ts.isPropertyAccessExpression(callee) && IN_PLACE.has(callee.name.text)
  return isMethod ? callee : undefined
}

function lowerInPlace(node: ts.CallExpression, context: Context): ir.Statement | undefined {
  const callee = inPlace(node.expression)
  if (!callee) return undefined
  const method = callee.name.text
  const array = lowerExpression(callee.expression, context)
  if (array.type.kind !== 'array') return undefined
  const target =
    array.kind === 'state' || array.kind === 'member' ? array : variable(callee.expression, context)
  if (!target) {
    throw refuse(
      context,
      callee.expression,
      'unsupported-statement',
      `${method} only works on an array that a state, a variable or a field holds, for now`,
    )
  }
  const values = node.arguments.map((argument) => {
    if (ts.isSpreadElement(argument)) {
      throw refuse(
        context,
        argument,
        'unsupported-statement',
        `${method} takes its values one by one, for now`,
      )
    }
    return { argument, value: lowerExpression(argument, context) }
  })
  const [first, second, ...others] = values
  if (method === 'push') {
    if (!first || second) {
      throw refuse(context, node, 'unsupported-statement', 'push takes exactly one value for now')
    }
    const value = conform(first.value, array.type.element, first.argument, context)
    return { kind: 'append', target, value, span: context.span(node) }
  }
  if (!first || !second || others.length > 0) {
    throw refuse(
      context,
      node,
      'unsupported-statement',
      'splice takes where to start and how many elements to take out, and puts none in, for now',
    )
  }
  return {
    kind: 'remove',
    target,
    start: first.value,
    count: second.value,
    span: context.span(node),
  }
}

/** A variable about to be changed, which is what makes it mutable. */
function variable(node: ts.Expression, context: Context): ir.LocalReference | undefined {
  if (ts.isParenthesizedExpression(node)) return variable(node.expression, context)
  const symbol = ts.isIdentifier(node) ? context.checker.getSymbolAtLocation(node) : undefined
  const declared = symbol && context.variables.get(symbol)
  if (!declared) return undefined
  declared.mutable = true
  return context.locals.get(symbol)
}

function assign(
  place: ir.Place,
  operator: ir.AssignmentOperator,
  value: ir.Expression,
  node: ts.Node,
  context: Context,
): ir.Assignment {
  const appends = operator === '+=' && place.type.kind === 'string'
  return {
    kind: 'assign',
    target: place,
    operator,
    value: appends ? ir.interpolate([value]) : value,
    span: context.span(node),
  }
}

export function lowerPlace(node: ts.Expression, context: Context): ir.Place {
  if (ts.isParenthesizedExpression(node)) return lowerPlace(node.expression, context)
  const read = context.bindings.read(node)
  if (read?.kind === 'state') return read
  const bound = context.bindings.bound?.(node)
  if (bound) return bound
  const assigned = read ? undefined : variable(node, context)
  if (assigned) return assigned
  if (!read && ts.isPropertyAccessExpression(node)) {
    const member = lowerExpression(node, context)
    if (member.kind === 'member') return member
  }
  throw refuse(
    context,
    node,
    'unsupported-assignment',
    'Only component state, a variable and the fields of an object can be assigned',
  )
}

function isAssignment(kind: ts.SyntaxKind): boolean {
  return kind >= ts.SyntaxKind.FirstAssignment && kind <= ts.SyntaxKind.LastAssignment
}

function unsupported(node: ts.Node, context: Context) {
  return refuse(
    context,
    node,
    'unsupported-statement',
    `This statement is not supported yet (${ts.SyntaxKind[node.kind]})`,
  )
}
