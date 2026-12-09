import * as ir from '@rafaelaugusto/typewing-ir'
import ts from 'typescript'
import { refuse, type Context } from './context.js'
import { lowerExpression } from './expression.js'
import { describeType } from './type.js'

const BOOLEAN = { kind: 'boolean' } as const
const DOUBLE = { kind: 'double' } as const
const STRING = { kind: 'string' } as const

const clockParts = new Map<string, ir.ClockPart['part']>([
  ['getFullYear', 'year'],
  ['getMonth', 'month'],
  ['getDate', 'day'],
  ['getHours', 'hour'],
  ['getMinutes', 'minute'],
])

const REWRITINGS: ReadonlySet<string> = new Set<ir.Rewriting['method']>([
  'trim',
  'toUpperCase',
  'toLowerCase',
])
const MATCHES: ReadonlySet<string> = new Set<ir.Match['method']>([
  'includes',
  'startsWith',
  'endsWith',
])
const ROUNDINGS: ReadonlySet<string> = new Set<ir.RoundingMethod>([
  'round',
  'floor',
  'ceil',
  'trunc',
])

/**
 * A call of what JavaScript itself gives: a method of a string or of a number, or one of the
 * functions that turn one into the other. Any other call is not one of these.
 */
export function lowerBuiltin(node: ts.CallExpression, context: Context): ir.Expression | undefined {
  const callee = node.expression
  if (ts.isIdentifier(callee)) {
    return isGlobal(callee, context) ? lowerGlobal(callee.text, node, context) : undefined
  }
  if (!ts.isPropertyAccessExpression(callee)) return undefined
  const owner = callee.expression
  if (
    ts.isNewExpression(owner) &&
    ts.isIdentifier(owner.expression) &&
    owner.expression.text === 'Date' &&
    isGlobal(owner.expression, context) &&
    !owner.arguments?.length &&
    !node.arguments.length
  ) {
    const part = clockParts.get(callee.name.text)
    if (part) return { kind: 'clockPart', part, type: { kind: 'integer' } }
  }
  if (ts.isIdentifier(owner) && isGlobal(owner, context)) {
    return lowerGlobal(`${owner.text}.${callee.name.text}`, node, context)
  }
  const { flags } = context.checker.getTypeAtLocation(owner)
  if (!(flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike))) return undefined
  const optional = callee.questionDotToken ?? node.questionDotToken
  if (optional) throw refuse(context, optional, 'unsupported-operator', '?. is not supported yet')
  const of = lowerExpression(owner, context)
  return of.type.kind === 'string'
    ? lowerStringMethod(of, callee.name, node, context)
    : lowerNumberMethod(of, callee.name, node, context)
}

/** Whether a name is the one that JavaScript gives, and not something an app declared under it. */
function isGlobal(name: ts.Identifier, { program, checker }: Context): boolean {
  const declarations = checker.getSymbolAtLocation(name)?.declarations ?? []
  return (
    declarations.length > 0 &&
    declarations.every((declaration) =>
      program.isSourceFileDefaultLibrary(declaration.getSourceFile()),
    )
  )
}

function given(node: ts.CallExpression, count: number, name: string, context: Context) {
  const values = node.arguments
  if (values.length === count && !values.some(ts.isSpreadElement)) {
    return values.map((value) => lowerExpression(value, context))
  }
  const takes = count === 0 ? 'nothing' : count === 1 ? 'one value' : `${count} values`
  throw refuse(context, node, 'unsupported-expression', `${name} takes ${takes}, for now`)
}

function lowerGlobal(name: string, node: ts.CallExpression, context: Context): ir.Expression {
  const unsupported = (message: string) => refuse(context, node, 'unsupported-expression', message)
  const one = () => given(node, 1, name, context)[0]!
  const number = () => {
    const operand = one()
    if (ir.isNumeric(operand.type)) return operand
    throw unsupported(`${name} takes a number, and this is ${describeType(operand.type)}`)
  }
  const [, method] = name.split('.')
  if (name === 'String') return ir.interpolate([one()])
  if (name === 'Number') {
    const value = one()
    if (ir.isNumeric(value.type)) return value
    if (value.type.kind === 'string') return { kind: 'parse', text: value, type: DOUBLE }
    throw unsupported(`Number takes a string or a number, and this is ${describeType(value.type)}`)
  }
  if (name === 'isNaN' || name === 'Number.isNaN') {
    return { kind: 'isNaN', operand: number(), type: BOOLEAN }
  }
  if (name === 'Math.abs') return { kind: 'abs', operand: number(), type: DOUBLE }
  if (name.startsWith('Math.') && method !== undefined && ROUNDINGS.has(method)) {
    return { kind: 'round', method: method as ir.RoundingMethod, operand: number(), type: DOUBLE }
  }
  throw unsupported(`${name} is not supported yet`)
}

function lowerStringMethod(
  of: ir.Expression,
  name: ts.MemberName,
  node: ts.CallExpression,
  context: Context,
): ir.Expression {
  const method = name.text
  if (REWRITINGS.has(method)) {
    given(node, 0, method, context)
    return { kind: 'rewrite', method: method as ir.Rewriting['method'], of, type: STRING }
  }
  if (MATCHES.has(method)) {
    const [value] = given(node, 1, method, context)
    if (value?.type.kind !== 'string') {
      throw refuse(context, node, 'unsupported-operands', `${method} looks for a string`)
    }
    return { kind: 'match', method: method as ir.Match['method'], of, value, type: BOOLEAN }
  }
  if (method === 'toString') {
    given(node, 0, method, context)
    return of
  }
  throw refuse(
    context,
    name,
    'unsupported-expression',
    `${method} is not supported on a string yet`,
  )
}

function lowerNumberMethod(
  of: ir.Expression,
  name: ts.MemberName,
  node: ts.CallExpression,
  context: Context,
): ir.Expression {
  const method = name.text
  if (method === 'toString') {
    given(node, 0, method, context)
    return ir.interpolate([of])
  }
  if (method === 'toFixed') {
    const [written] = node.arguments
    const digits =
      written === undefined ? 0 : ts.isNumericLiteral(written) ? Number(written.text) : -1
    if (node.arguments.length > 1 || !Number.isInteger(digits) || digits < 0 || digits > 100) {
      throw refuse(
        context,
        written ?? node,
        'unsupported-expression',
        'toFixed takes how many digits to write as a number from 0 to 100, written here, for now',
      )
    }
    return { kind: 'fixed', value: of, digits, type: STRING }
  }
  throw refuse(
    context,
    name,
    'unsupported-expression',
    `${method} is not supported on a number yet`,
  )
}
