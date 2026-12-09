import * as ir from '@typewing/ir'
import ts from 'typescript'
import { recover } from '../refusal.js'
import { refuse, type Context } from './context.js'
import { lowerExpression } from './expression.js'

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
  if (!ts.isBlock(body)) {
    return recover(context.diagnostics, () => [lowerEffect(body, context)]) ?? []
  }
  return body.statements.flatMap(
    (statement) => recover(context.diagnostics, () => [lowerStatement(statement, context)]) ?? [],
  )
}

function lowerStatement(node: ts.Statement, context: Context): ir.Statement {
  if (ts.isExpressionStatement(node)) return lowerEffect(node.expression, context)
  throw unsupported(node, context)
}

function lowerEffect(node: ts.Expression, context: Context): ir.Statement {
  if (ts.isParenthesizedExpression(node)) return lowerEffect(node.expression, context)
  if (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) {
    const operator = steps.get(node.operator)
    if (operator) {
      const one: ir.Literal = { kind: 'literal', value: 1, type: { kind: 'double' } }
      return assign(target(node.operand, context), operator, one, node, context)
    }
  }
  if (ts.isBinaryExpression(node) && isAssignment(node.operatorToken.kind)) {
    const operator = assignments.get(node.operatorToken.kind)
    if (operator) {
      const state = target(node.left, context)
      return assign(state, operator, lowerExpression(node.right, context), node, context)
    }
    throw refuse(
      context,
      node.operatorToken,
      'unsupported-operator',
      `The operator ${node.operatorToken.getText()} is not supported yet`,
    )
  }
  if (ts.isCallExpression(node) && node.arguments.length === 0) {
    const name = context.bindings.function(node.expression)
    if (name) return { kind: 'call', function: name, span: context.span(node) }
  }
  throw unsupported(node, context)
}

function assign(
  state: ir.StateReference,
  operator: ir.AssignmentOperator,
  value: ir.Expression,
  node: ts.Node,
  context: Context,
): ir.Assignment {
  const appends = operator === '+=' && state.type.kind === 'string'
  return {
    kind: 'assign',
    target: state,
    operator,
    value: appends ? ir.interpolate([value]) : value,
    span: context.span(node),
  }
}

function target(node: ts.Expression, context: Context): ir.StateReference {
  const state = context.bindings.state(node)
  if (state) return state
  throw refuse(context, node, 'unsupported-assignment', 'Only component state can be assigned')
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
