import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import { describeType } from '@rafaelaugusto/mavis-compiler-ir'
import ts from 'typescript'
import { refuse, type Context, type Typing } from './context.js'

export function lowerType(type: ts.Type, node: ts.Node, context: Typing): ir.Type {
  const lowered = supportedType(type, context)
  if (lowered) return lowered
  const written = context.checker.typeToString(type)
  const isPending = context.checker.getAwaitedType(type) !== type
  throw refuse(
    context,
    node,
    'unsupported-type',
    isPending
      ? `This is a ${written}, which finishes later: await it in an async function`
      : `The type ${written} is not supported yet`,
  )
}

export function supportedType(type: ts.Type, context: Typing): ir.Type | undefined {
  const { checker, models } = context
  if (type.flags & ts.TypeFlags.NumberLike) return { kind: 'double' }
  if (type.flags & ts.TypeFlags.StringLike) return { kind: 'string' }
  if (type.flags & ts.TypeFlags.BooleanLike) return { kind: 'boolean' }
  if (type.isUnion()) {
    const present = type.types.filter((member) => !isMissing(member))
    const [first, ...rest] = present.map((member) => supportedType(member, context))
    const joined =
      first && rest.every((other) => other && ir.sameType(first, other)) ? first : undefined
    return joined && present.length < type.types.length ? ir.optional(joined) : joined
  }
  if (checker.isArrayType(type)) {
    const [argument] = checker.getTypeArguments(type as ts.TypeReference)
    const element = argument && supportedType(argument, context)
    return element && { kind: 'array', element }
  }
  const model = models.of(type)
  return model && { kind: 'object', name: model.name }
}

/** null, undefined or void: what a value that may be missing is when it is. */
export function isMissing(type: ts.Type): boolean {
  return (type.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void)) !== 0
}

/** Whether a value of the type may be null or undefined, as TypeScript has it at that place. */
export function mayBeMissing(type: ts.Type): boolean {
  return isMissing(type) || (type.isUnion() && type.types.some(isMissing))
}

/** The type that holds a value of either, an integer being a number like a double. */
export function commonType(first: ir.Type, second: ir.Type): ir.Type | undefined {
  if (first.kind === 'optional' || second.kind === 'optional') {
    const inner = commonType(ir.present(first), ir.present(second))
    return inner && ir.optional(inner)
  }
  if (ir.isNumeric(first) && ir.isNumeric(second)) {
    return first.kind === second.kind ? first : { kind: 'double' }
  }
  if (first.kind === 'array' && second.kind === 'array') {
    const element = commonType(first.element, second.element)
    return element && { kind: 'array', element }
  }
  return ir.sameType(first, second) ? first : undefined
}

/**
 * TypeScript takes an object for any type that asks for no more than it has. A model is only
 * taken as itself, so a value on its way into a place of another type is refused.
 */
export function conform(
  value: ir.Expression,
  type: ir.Type,
  node: ts.Node,
  context: Context,
): ir.Expression {
  if (ir.sameType(value.type, type)) return value
  if (type.kind === 'optional') {
    if (value.kind === 'nothing') return { ...value, type }
    if (ir.sameType(value.type, type.of)) return value
  }
  throw refuse(
    context,
    node,
    'unsupported-type',
    `This is ${describeType(value.type)} where ${describeType(type)} is expected, which is not supported yet`,
  )
}

export { describeType } from '@rafaelaugusto/mavis-compiler-ir'
