import * as ir from '@typewing/ir'
import ts from 'typescript'
import { refuse, type Context } from './context.js'
import { commonType, describeType, supportedType } from './type.js'

type Combine = (left: ir.Expression, right: ir.Expression) => ir.Expression | undefined

const BOOLEAN = { kind: 'boolean' } as const
const DOUBLE = { kind: 'double' } as const

const arithmetic =
  (operator: ir.ArithmeticOperator): Combine =>
  (left, right) =>
    ir.isNumeric(left.type) && ir.isNumeric(right.type)
      ? { kind: 'arithmetic', operator, left, right, type: DOUBLE }
      : undefined

const sum: Combine = (left, right) => {
  const joins = left.type.kind === 'string' || right.type.kind === 'string'
  return arithmetic('+')(left, right) ?? (joins ? ir.interpolate([left, right]) : undefined)
}

const equality =
  (operator: '==' | '!='): Combine =>
  (left, right) => {
    const type = commonType(left.type, right.type)
    return type && type.kind !== 'array'
      ? { kind: 'comparison', operator, left, right, type: BOOLEAN }
      : undefined
  }

const ordering =
  (operator: '<' | '<=' | '>' | '>='): Combine =>
  (left, right) =>
    ir.isNumeric(left.type) && ir.isNumeric(right.type)
      ? { kind: 'comparison', operator, left, right, type: BOOLEAN }
      : undefined

const logical =
  (operator: ir.LogicalOperator): Combine =>
  (left, right) =>
    left.type.kind === 'boolean' && right.type.kind === 'boolean'
      ? { kind: 'logical', operator, left, right, type: BOOLEAN }
      : undefined

const operators = new Map<ts.SyntaxKind, Combine>([
  [ts.SyntaxKind.PlusToken, sum],
  [ts.SyntaxKind.MinusToken, arithmetic('-')],
  [ts.SyntaxKind.AsteriskToken, arithmetic('*')],
  [ts.SyntaxKind.SlashToken, arithmetic('/')],
  [ts.SyntaxKind.EqualsEqualsEqualsToken, equality('==')],
  [ts.SyntaxKind.ExclamationEqualsEqualsToken, equality('!=')],
  [ts.SyntaxKind.LessThanToken, ordering('<')],
  [ts.SyntaxKind.LessThanEqualsToken, ordering('<=')],
  [ts.SyntaxKind.GreaterThanToken, ordering('>')],
  [ts.SyntaxKind.GreaterThanEqualsToken, ordering('>=')],
  [ts.SyntaxKind.AmpersandAmpersandToken, logical('&&')],
  [ts.SyntaxKind.BarBarToken, logical('||')],
])

const strict = new Map<ts.SyntaxKind, string>([
  [ts.SyntaxKind.EqualsEqualsToken, '==='],
  [ts.SyntaxKind.ExclamationEqualsToken, '!=='],
])

export function lowerExpression(node: ts.Expression, context: Context): ir.Expression {
  const read = context.bindings.read(node) ?? local(node, context)
  if (read) return read
  if (ts.isParenthesizedExpression(node)) return lowerExpression(node.expression, context)
  if (ts.isNumericLiteral(node)) return { kind: 'literal', value: Number(node.text), type: DOUBLE }
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return ir.text(node.text)
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword || node.kind === ts.SyntaxKind.FalseKeyword) {
    return { kind: 'literal', value: node.kind === ts.SyntaxKind.TrueKeyword, type: BOOLEAN }
  }
  if (ts.isTemplateExpression(node)) return lowerTemplate(node, context)
  if (ts.isBinaryExpression(node)) return lowerBinary(node, context)
  if (ts.isPrefixUnaryExpression(node)) return lowerUnary(node, context)
  if (ts.isConditionalExpression(node)) return lowerConditional(node, context)
  if (ts.isArrayLiteralExpression(node)) return lowerArray(node, context)
  if (ts.isPropertyAccessExpression(node) && node.name.text === 'length') {
    const of = lowerExpression(node.expression, context)
    if (of.type.kind === 'array' || of.type.kind === 'string') {
      return { kind: 'length', of, type: { kind: 'integer' } }
    }
  }
  throw refuse(
    context,
    node,
    'unsupported-expression',
    `This expression is not supported yet (${ts.SyntaxKind[node.kind]})`,
  )
}

export function lowerCondition(node: ts.Expression, context: Context): ir.Expression {
  const condition = lowerExpression(node, context)
  if (condition.type.kind === 'boolean') return condition
  throw refuse(
    context,
    node,
    'unsupported-condition',
    `A condition has to be a boolean for now, and this is ${describeType(condition.type)}`,
  )
}

function local(node: ts.Expression, context: Context): ir.LocalReference | undefined {
  const symbol = ts.isIdentifier(node) ? context.checker.getSymbolAtLocation(node) : undefined
  return symbol && context.locals.get(symbol)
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
  const token = node.operatorToken
  const combine = operators.get(token.kind)
  if (!combine) {
    const instead = strict.get(token.kind)
    throw refuse(
      context,
      token,
      'unsupported-operator',
      instead
        ? `The operator ${token.getText()} is not supported: use ${instead}`
        : `The operator ${token.getText()} is not supported yet`,
    )
  }
  const left = lowerExpression(node.left, context)
  const right = lowerExpression(node.right, context)
  const combined = combine(left, right)
  if (combined) return combined
  throw refuse(
    context,
    node,
    'unsupported-operands',
    `The operator ${token.getText()} is not supported between ${describeType(left.type)} and ${describeType(right.type)}`,
  )
}

function lowerUnary(node: ts.PrefixUnaryExpression, context: Context): ir.Expression {
  const negates = node.operator === ts.SyntaxKind.MinusToken
  if (!negates && node.operator !== ts.SyntaxKind.ExclamationToken) {
    throw refuse(
      context,
      node,
      'unsupported-operator',
      `The operator ${ts.tokenToString(node.operator)} is not supported yet`,
    )
  }
  const operand = lowerExpression(node.operand, context)
  if (!negates && operand.type.kind === 'boolean') return { kind: 'not', operand, type: BOOLEAN }
  if (negates && ir.isNumeric(operand.type)) {
    if (operand.kind === 'literal' && typeof operand.value === 'number' && operand.value !== 0) {
      return { ...operand, value: -operand.value }
    }
    return { kind: 'negation', operand, type: DOUBLE }
  }
  throw refuse(
    context,
    node,
    'unsupported-operands',
    `The operator ${negates ? '-' : '!'} is not supported on ${describeType(operand.type)}`,
  )
}

function lowerConditional(node: ts.ConditionalExpression, context: Context): ir.Expression {
  const condition = lowerCondition(node.condition, context)
  const then = lowerExpression(node.whenTrue, context)
  const otherwise = lowerExpression(node.whenFalse, context)
  const type = commonType(then.type, otherwise.type)
  if (type) return { kind: 'conditional', condition, then, else: otherwise, type }
  throw refuse(
    context,
    node,
    'unsupported-operands',
    `Both results of ?: need the same type, and these are ${describeType(then.type)} and ${describeType(otherwise.type)}`,
  )
}

function lowerArray(node: ts.ArrayLiteralExpression, context: Context): ir.Expression {
  const { checker } = context
  const written = checker.getTypeAtLocation(node)
  const type = [checker.getContextualType(node), written]
    .map((candidate) => candidate && supportedType(candidate, checker))
    .find((candidate) => candidate?.kind === 'array')
  if (type?.kind !== 'array') {
    throw refuse(
      context,
      node,
      'unsupported-type',
      `The type ${checker.typeToString(written)} is not supported yet`,
    )
  }
  const elements = node.elements.map((element) => lowerExpression(element, context))
  return { kind: 'array', elements, type }
}
