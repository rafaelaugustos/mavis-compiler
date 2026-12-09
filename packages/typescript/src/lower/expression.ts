import * as ir from '@typewing/ir'
import ts from 'typescript'
import { refuse, type Context, type Signature } from './context.js'
import { commonType, conform, describeType, supportedType } from './type.js'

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
  if (ts.isObjectLiteralExpression(node)) return lowerObject(node, context)
  if (ts.isPropertyAccessExpression(node)) return lowerMember(node, context)
  if (ts.isCallExpression(node)) return lowerInvocation(node, context)
  if (ts.isIdentifier(node)) {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      `${node.text} is not a state, a computed value or a local, so it cannot be read here`,
    )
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
    .map((candidate) => candidate && supportedType(candidate, context))
    .find((candidate) => candidate?.kind === 'array')
  if (type?.kind !== 'array') {
    throw refuse(
      context,
      node,
      'unsupported-type',
      `The type ${checker.typeToString(written)} is not supported yet`,
    )
  }
  const elements = node.elements.map((element) =>
    conform(lowerExpression(element, context), type.element, element, context),
  )
  return { kind: 'array', elements, type }
}

function lowerObject(node: ts.ObjectLiteralExpression, context: Context): ir.Expression {
  const { checker, models } = context
  const written = checker.getTypeAtLocation(node)
  const type = [checker.getContextualType(node), written]
    .map((candidate) => candidate && supportedType(candidate, context))
    .find((candidate) => candidate?.kind === 'object')
  const model = type?.kind === 'object' ? models.named(type.name) : undefined
  if (type?.kind !== 'object' || !model) {
    throw refuse(
      context,
      node,
      'unsupported-type',
      'This object has no type the component declares: give it an interface',
    )
  }
  const values = new Map<string, ir.Expression>()
  for (const property of node.properties) {
    const value = ts.isPropertyAssignment(property)
      ? lowerExpression(property.initializer, context)
      : ts.isShorthandPropertyAssignment(property)
        ? shorthand(property, context)
        : undefined
    const name = property.name
    if (!value || !name || !(ts.isIdentifier(name) || ts.isStringLiteral(name))) {
      throw refuse(
        context,
        property,
        'unsupported-expression',
        'An object is written with a value for each of its fields, for now',
      )
    }
    values.set(name.text, value)
  }
  const fields = model.fields.flatMap((field) => {
    const value = values.get(field.name)
    return value ? [{ name: field.name, value: conform(value, field.type, node, context) }] : []
  })
  return { kind: 'object', fields, type }
}

function shorthand(node: ts.ShorthandPropertyAssignment, context: Context): ir.Expression {
  const symbol = context.checker.getShorthandAssignmentValueSymbol(node)
  const read = symbol && context.locals.get(symbol)
  if (read) return read
  throw refuse(
    context,
    node,
    'unsupported-expression',
    `Write this field as ${node.name.text}: followed by its value`,
  )
}

function lowerMember(node: ts.PropertyAccessExpression, context: Context): ir.Expression {
  if (node.questionDotToken) {
    throw refuse(context, node.questionDotToken, 'unsupported-operator', '?. is not supported yet')
  }
  const of = lowerExpression(node.expression, context)
  const name = node.name.text
  if (name === 'length' && (of.type.kind === 'array' || of.type.kind === 'string')) {
    return { kind: 'length', of, type: { kind: 'integer' } }
  }
  const model = of.type.kind === 'object' ? context.models.named(of.type.name) : undefined
  const field = model?.fields.find((candidate) => candidate.name === name)
  if (field) return { kind: 'member', of, name, type: field.type }
  throw refuse(
    context,
    node.name,
    'unsupported-expression',
    `${name} is not supported on ${describeType(of.type)} yet`,
  )
}

function lowerInvocation(node: ts.CallExpression, context: Context): ir.Expression {
  const called = context.bindings.function(node.expression)
  if (!called) {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      'Only the functions of the component can be called for now',
    )
  }
  if (!called.result) {
    throw refuse(
      context,
      node,
      'unsupported-expression',
      `${called.name} gives nothing back to use here`,
    )
  }
  return {
    kind: 'invoke',
    function: called.name,
    arguments: lowerArguments(node, called, context),
    type: called.result,
  }
}

export function lowerArguments(
  node: ts.CallExpression,
  called: Signature,
  context: Context,
): ir.Expression[] {
  return node.arguments.map((argument, position) => {
    const parameter = called.parameters[position]
    if (ts.isSpreadElement(argument) || !parameter) {
      throw refuse(
        context,
        argument,
        'unsupported-expression',
        `${called.name} takes one value for each of its parameters`,
      )
    }
    return conform(lowerExpression(argument, context), parameter.type, argument, context)
  })
}
