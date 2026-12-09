import * as ir from '@typewing/ir'
import ts from 'typescript'
import { recover } from '../refusal.js'
import { refuse, type Context } from './context.js'
import { lowerArguments, lowerCondition, lowerExpression } from './expression.js'
import { conform } from './type.js'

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
  return ts.isCallExpression(node) && isPush(node.expression)
}

function lowerStatements(statements: readonly ts.Statement[], context: Context): ir.Statement[] {
  return statements.flatMap(
    (statement) => recover(context.diagnostics, () => [lowerStatement(statement, context)]) ?? [],
  )
}

function lowerStatement(node: ts.Statement, context: Context): ir.Statement {
  if (ts.isExpressionStatement(node)) return lowerEffect(node.expression, context)
  if (ts.isIfStatement(node)) return lowerIf(node, context)
  if (ts.isReturnStatement(node)) {
    if (node.expression) return giveBack(node.expression, node, context)
    return { kind: 'return', value: undefined, span: context.span(node) }
  }
  if (ts.isVariableStatement(node)) {
    throw refuse(
      context,
      node,
      'unsupported-statement',
      'A variable inside a function is not supported yet',
    )
  }
  throw unsupported(node, context)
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
    const appended = lowerAppend(node, context)
    if (appended) return appended
    const called = context.bindings.function(node.expression)
    if (called) {
      return {
        kind: 'call',
        function: called.name,
        arguments: lowerArguments(node, called, context),
        span: context.span(node),
      }
    }
  }
  throw unsupported(node, context)
}

function isPush(callee: ts.Expression): callee is ts.PropertyAccessExpression {
  return ts.isPropertyAccessExpression(callee) && callee.name.text === 'push'
}

function lowerAppend(node: ts.CallExpression, context: Context): ir.Append | undefined {
  const callee = node.expression
  if (!isPush(callee)) return undefined
  const array = lowerExpression(callee.expression, context)
  if (array.type.kind !== 'array') return undefined
  if (array.kind !== 'state' && array.kind !== 'member') {
    throw refuse(
      context,
      callee.expression,
      'unsupported-statement',
      'push only works on an array that a state or a field holds, for now',
    )
  }
  const [value] = node.arguments
  if (!value || node.arguments.length > 1 || ts.isSpreadElement(value)) {
    throw refuse(context, node, 'unsupported-statement', 'push takes exactly one value for now')
  }
  return {
    kind: 'append',
    target: array,
    value: conform(lowerExpression(value, context), array.type.element, value, context),
    span: context.span(node),
  }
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
  if (!read && ts.isPropertyAccessExpression(node)) {
    const member = lowerExpression(node, context)
    if (member.kind === 'member') return member
  }
  throw refuse(
    context,
    node,
    'unsupported-assignment',
    'Only component state and the fields of an object can be assigned',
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
