import type * as ir from '@typewing/ir'
import { before, binding, refuse, type Site } from '../site.js'
import { doubleLiteral, escaped, identifier, local, owned, typeName } from '../swift.js'

type Infix = ir.Arithmetic | ir.Comparison | ir.Logical

const PRECEDENCE: Record<Infix['operator'], number> = {
  '||': 1,
  '&&': 2,
  '==': 3,
  '!=': 3,
  '<': 3,
  '<=': 3,
  '>': 3,
  '>=': 3,
  '+': 4,
  '-': 4,
  '*': 5,
  '/': 5,
}

export function expression(node: ir.Expression, site: Site): string {
  switch (node.kind) {
    case 'literal':
      if (typeof node.value === 'string') return `"${escaped(node.value)}"`
      if (typeof node.value === 'boolean') return String(node.value)
      return node.type.kind === 'double' ? doubleLiteral(node.value) : String(node.value)
    case 'state':
    case 'computed':
    case 'prop':
      return owned(node.name, site)
    case 'local':
      return identifier(node.name)
    case 'arithmetic':
    case 'comparison':
    case 'logical':
      return infix(node, site)
    case 'negation':
      return `-${primary(node.operand, site)}`
    case 'not':
      return `!${primary(node.operand, site)}`
    case 'conditional': {
      const part = (child: ir.Expression) =>
        child.kind === 'conditional' ? primary(child, site) : expression(child, site)
      return `${part(node.condition)} ? ${part(node.then)} : ${part(node.else)}`
    }
    case 'array':
      return `[${node.elements.map((element) => expression(element, site)).join(', ')}]`
    case 'concat':
      return node.parts.length === 1
        ? node.parts.map((part) => expression(part, site)).join()
        : node.parts.map((part) => primary(part, site)).join(' + ')
    case 'sequence':
      return `Array(${range(node, site)})`
    case 'traverse':
      return traversal(node, site)
    case 'search':
      return search(node, site)
    case 'object': {
      const fields = node.fields.map(
        (field) => `${identifier(field.name)}: ${expression(field.value, site)}`,
      )
      return `${typeName(node.type)}(${fields.join(', ')})`
    }
    case 'member':
      return `${primary(node.of, site)}.${identifier(node.name)}`
    case 'invoke':
      return invocation(node.function, node.arguments, site)
    case 'length':
      return `${primary(node.of, site)}.${node.of.type.kind === 'string' ? 'utf16.count' : 'count'}`
    case 'interpolation':
      return `"${node.parts.map((part) => interpolated(part, site)).join('')}"`
    case 'convert':
      return node.type.kind === 'array'
        ? converted(primary(node.value, site), node.type)
        : converted(expression(node.value, site), node.type)
  }
}

export function invocation(name: string, values: ir.Expression[], site: Site): string {
  return `${owned(name, site)}(${values.map((value) => expression(value, site)).join(', ')})`
}

/**
 * The whole numbers from 1 to a count, as the range it is in Swift. The range is half-open
 * because `1...0` is not an empty range but a crash.
 */
export function range({ count }: ir.Sequence, site: Site): string {
  if (count.type.kind !== 'integer') {
    refuse(
      site,
      'unsupported-count',
      'A number that may have a fraction cannot say how many times to repeat',
    )
  }
  if (count.kind === 'literal' && typeof count.value === 'number' && count.value >= 1) {
    return `1...${count.value}`
  }
  const one: ir.Literal = { kind: 'literal', value: 1, type: { kind: 'integer' } }
  const past: ir.Arithmetic = {
    kind: 'arithmetic',
    operator: '+',
    left: count,
    right: one,
    type: { kind: 'integer' },
  }
  return `1..<${expression(past, site)}`
}

/**
 * Each method as Swift has it. A function that takes the position gets it from `enumerated`,
 * and a position that was not found is -1, as it is in JavaScript.
 */
function traversal(node: ir.Traversal, site: Site): string {
  const names = [node.index, node.item].flatMap((name) =>
    name === undefined ? [] : [local(name, site)],
  )
  const inside = before(binding(site, [node.item, node.index]), false)
  const closure = `{ ${names.join(', ')} in ${expression(node.body, inside)} }`
  const isCounted = node.index !== undefined
  const elements = `${primary(node.of, site)}${isCounted ? '.enumerated()' : ''}`
  const call = (method: string, label = '') =>
    site.beforeBrace
      ? `${elements}.${method}(${label}${closure})`
      : `${elements}.${method} ${closure}`
  switch (node.method) {
    case 'filter':
      return isCounted ? `${call('filter')}.map(\\.element)` : call('filter')
    case 'map':
      return call('map')
    case 'some':
      return call('contains', 'where: ')
    case 'every':
      return call('allSatisfy')
    case 'findIndex':
      return isCounted
        ? `${call('first', 'where: ')}?.offset ?? -1`
        : `${call('firstIndex', 'where: ')} ?? -1`
  }
}

/** Swift's `==` on two objects is not there to use: they are told apart by `===`. */
function search(node: ir.Search, site: Site): string {
  const of = primary(node.of, site)
  const value = expression(node.value, before(site, false))
  const element = node.of.type.kind === 'array' ? node.of.type.element : node.value.type
  const where = (method: string) => {
    const closure = `{ $0 === ${value} }`
    return site.beforeBrace ? `${of}.${method}(where: ${closure})` : `${of}.${method} ${closure}`
  }
  if (node.method === 'indexOf') {
    const found = element.kind === 'object' ? where('firstIndex') : `${of}.firstIndex(of: ${value})`
    return `${found} ?? -1`
  }
  if (element.kind === 'double') {
    refuse(
      site,
      'unsupported-search',
      'includes on numbers that may have a fraction is not supported yet: it finds NaN, which no comparison does',
    )
  }
  return element.kind === 'object' ? where('contains') : `${of}.contains(${value})`
}

/** Whether an expression ends in `?? -1`, which binds less than any operator it could meet. */
function isCoalesced(node: ir.Expression): boolean {
  return (
    (node.kind === 'traverse' && node.method === 'findIndex') ||
    (node.kind === 'search' && node.method === 'indexOf')
  )
}

/** An expression that a member or a prefix operator applies to as a whole. */
export function primary(node: ir.Expression, site: Site): string {
  const text = expression(node, site)
  return isPrimary(node) ? text : `(${text})`
}

function isPrimary(node: ir.Expression): boolean {
  switch (node.kind) {
    case 'literal':
      return typeof node.value !== 'number' || node.value >= 0
    case 'state':
    case 'computed':
    case 'prop':
    case 'local':
    case 'array':
    case 'sequence':
    case 'object':
    case 'member':
    case 'invoke':
    case 'length':
    case 'interpolation':
    case 'convert':
      return true
    case 'concat':
      return node.parts.length === 1
    case 'traverse':
    case 'search':
      return !isCoalesced(node)
    case 'arithmetic':
    case 'negation':
    case 'comparison':
    case 'logical':
    case 'not':
    case 'conditional':
      return false
  }
}

function isInfix(node: ir.Expression): node is Infix {
  return node.kind === 'arithmetic' || node.kind === 'comparison' || node.kind === 'logical'
}

/** Swift's comparisons do not chain, so one inside another is always in parentheses. */
function infix(node: Infix, site: Site): string {
  const own = PRECEDENCE[node.operator]
  const operand = (child: ir.Expression, isRight: boolean) => {
    if (!isInfix(child)) {
      const groups = child.kind === 'conditional' || isCoalesced(child)
      return groups ? primary(child, site) : expression(child, site)
    }
    const theirs = PRECEDENCE[child.operator]
    const groups = theirs < own || (theirs === own && (isRight || node.kind === 'comparison'))
    return groups ? primary(child, site) : expression(child, site)
  }
  return `${operand(node.left, false)} ${spelled(node)} ${operand(node.right, true)}`
}

/** Two objects are equal when they are one object, which Swift asks with `===`. */
function spelled(node: Infix): string {
  const isIdentity = node.kind === 'comparison' && node.left.type.kind === 'object'
  return isIdentity ? `${node.operator}=` : node.operator
}

function converted(value: string, type: ir.Type): string {
  if (type.kind === 'array') return `${value}.map { ${converted('$0', type.element)} }`
  return `${typeName(type)}(${value})`
}

function interpolated(part: ir.Expression, site: Site): string {
  if (part.kind === 'literal' && typeof part.value === 'string') return escaped(part.value)
  if (part.type.kind === 'double') {
    refuse(
      site,
      'unsupported-number-text',
      'A number that may have a fraction cannot be turned into text yet',
    )
  } else if (part.type.kind === 'array') {
    refuse(site, 'unsupported-array-text', 'An array cannot be turned into text yet')
  } else if (part.type.kind === 'object') {
    refuse(site, 'unsupported-object-text', 'An object cannot be turned into text yet')
  }
  return `\\(${expression(part, site)})`
}
