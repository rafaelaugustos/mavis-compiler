import type * as ir from '@typewing/ir'
import ts from 'typescript'
import { refuse, type Context } from './context.js'

export function lowerType(type: ts.Type, node: ts.Node, context: Context): ir.Type {
  if (type.flags & ts.TypeFlags.NumberLike) return { kind: 'double' }
  if (type.flags & ts.TypeFlags.StringLike) return { kind: 'string' }
  if (type.flags & ts.TypeFlags.BooleanLike) return { kind: 'boolean' }
  throw refuse(
    context,
    node,
    'unsupported-type',
    `The type ${context.checker.typeToString(type)} is not supported yet`,
  )
}
