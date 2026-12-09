import * as ir from '@typewing/ir'
import ts from 'typescript'
import { refuse, type Context } from './context.js'

const arithmetic = new Map<ts.SyntaxKind, ir.ArithmeticOperator>([
  [ts.SyntaxKind.PlusToken, '+'],
  [ts.SyntaxKind.MinusToken, '-'],
  [ts.SyntaxKind.AsteriskToken, '*'],
  [ts.SyntaxKind.SlashToken, '/'],
])

export function lowerExpression(node: ts.Expression, context: Context): ir.Expression {
  const state = context.bindings.state(node)
  if (state) return state
  if (ts.isParenthesizedExpression(node)) return lowerExpression(node.expression, context)
  if (ts.isNumericLiteral(node)) {
    return { kind: 'literal', value: Number(node.text), type: { kind: 'double' } }
  }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return ir.text(node.text)
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword || node.kind === ts.SyntaxKind.FalseKeyword) {
    return {
      kind: 'literal',
      value: node.kind === ts.SyntaxKind.TrueKeyword,
      type: { kind: 'boolean' },
    }
  }
  if (ts.isTemplateExpression(node)) return lowerTemplate(node, context)
  if (ts.isBinaryExpression(node)) return lowerBinary(node, context)
  throw refuse(
    context,
    node,
    'unsupported-expression',
    `This expression is not supported yet (${ts.SyntaxKind[node.kind]})`,
  )
}

function lowerTemplate(node: ts.TemplateExpression, context: Context): ir.Expression {
  return ir.interpolate([
    ir.text(node.head.text),
    ...node.templateSpans.flatMap((span) => [
      lowerExpression(span.expression, context),
      ir.text(span.literal.text),
    ]),
  ])
}

function lowerBinary(node: ts.BinaryExpression, context: Context): ir.Expression {
  const operator = arithmetic.get(node.operatorToken.kind)
  if (!operator) {
    throw refuse(
      context,
      node.operatorToken,
      'unsupported-operator',
      `The operator ${node.operatorToken.getText()} is not supported yet`,
    )
  }
  const left = lowerExpression(node.left, context)
  const right = lowerExpression(node.right, context)
  if (ir.isNumeric(left.type) && ir.isNumeric(right.type)) {
    return { kind: 'binary', operator, left, right, type: { kind: 'double' } }
  }
  if (operator === '+' && (left.type.kind === 'string' || right.type.kind === 'string')) {
    return ir.interpolate([left, right])
  }
  throw refuse(
    context,
    node,
    'unsupported-operands',
    `The operator ${operator} is not supported between ${left.type.kind} and ${right.type.kind}`,
  )
}
