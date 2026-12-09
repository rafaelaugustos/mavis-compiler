import * as ir from '@typewing/ir'
import ts from 'typescript'
import { refuse, type Context } from './context.js'

export function lowerType(type: ts.Type, node: ts.Node, context: Context): ir.Type {
  const lowered = supportedType(type, context.checker)
  if (lowered) return lowered
  throw refuse(
    context,
    node,
    'unsupported-type',
    `The type ${context.checker.typeToString(type)} is not supported yet`,
  )
}

export function supportedType(type: ts.Type, checker: ts.TypeChecker): ir.Type | undefined {
  if (type.flags & ts.TypeFlags.NumberLike) return { kind: 'double' }
  if (type.flags & ts.TypeFlags.StringLike) return { kind: 'string' }
  if (type.flags & ts.TypeFlags.BooleanLike) return { kind: 'boolean' }
  if (!checker.isArrayType(type)) return undefined
  const [argument] = checker.getTypeArguments(type as ts.TypeReference)
  const element = argument && supportedType(argument, checker)
  return element && { kind: 'array', element }
}

/** The type that holds a value of either, an integer being a number like a double. */
export function commonType(first: ir.Type, second: ir.Type): ir.Type | undefined {
  if (ir.isNumeric(first) && ir.isNumeric(second)) {
    return first.kind === second.kind ? first : { kind: 'double' }
  }
  if (first.kind === 'array' && second.kind === 'array') {
    const element = commonType(first.element, second.element)
    return element && { kind: 'array', element }
  }
  return first.kind === second.kind ? first : undefined
}

export function describeType(type: ir.Type): string {
  switch (type.kind) {
    case 'integer':
    case 'double':
      return 'a number'
    case 'string':
      return 'a string'
    case 'boolean':
      return 'a boolean'
    case 'array':
      return 'an array'
  }
}
