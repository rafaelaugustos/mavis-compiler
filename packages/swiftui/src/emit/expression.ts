import type * as ir from '@typewing/ir'
import { refuse, type Site } from '../site.js'
import { doubleLiteral, escaped, identifier, typeName } from '../swift.js'

const PRECEDENCE: Record<ir.ArithmeticOperator, number> = { '+': 1, '-': 1, '*': 2, '/': 2 }

export function expression(node: ir.Expression, site: Site): string {
  switch (node.kind) {
    case 'literal':
      if (typeof node.value === 'string') return `"${escaped(node.value)}"`
      if (typeof node.value === 'boolean') return String(node.value)
      return node.type.kind === 'double' ? doubleLiteral(node.value) : String(node.value)
    case 'state':
      return identifier(node.name)
    case 'binary':
      return binary(node, site)
    case 'interpolation':
      return `"${node.parts.map((part) => interpolated(part, site)).join('')}"`
    case 'convert':
      return `${typeName(node.type)}(${expression(node.value, site)})`
  }
}

function binary(node: ir.Binary, site: Site): string {
  const operand = (child: ir.Expression, isRight: boolean) => {
    const text = expression(child, site)
    if (child.kind !== 'binary') return text
    const loose = PRECEDENCE[child.operator] - PRECEDENCE[node.operator]
    return loose < 0 || (loose === 0 && isRight) ? `(${text})` : text
  }
  return `${operand(node.left, false)} ${node.operator} ${operand(node.right, true)}`
}

function interpolated(part: ir.Expression, site: Site): string {
  if (part.kind === 'literal' && typeof part.value === 'string') return escaped(part.value)
  if (part.type.kind === 'double') {
    refuse(
      site,
      'unsupported-number-text',
      'A number that may have a fraction cannot be turned into text yet',
    )
  }
  return `\\(${expression(part, site)})`
}
