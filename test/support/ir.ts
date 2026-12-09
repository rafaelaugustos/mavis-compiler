import type * as ir from '@typewing/ir'

type Kind = Exclude<ir.Type['kind'], 'array'>

export const span: ir.Span = {
  file: 'test',
  start: { line: 1, column: 1 },
  end: { line: 1, column: 1 },
}

export const integer = (value: number): ir.Literal => literal(value, 'integer')
export const double = (value: number): ir.Literal => literal(value, 'double')

export function literal(value: number | string | boolean, kind: Kind): ir.Literal {
  return { kind: 'literal', value, type: { kind } }
}

export function state(name: string, type: Kind | ir.Type = 'double'): ir.StateReference {
  return { kind: 'state', name, type: typeof type === 'string' ? { kind: type } : type }
}

export function computed(name: string, kind: Kind = 'double'): ir.ComputedReference {
  return { kind: 'computed', name, type: { kind } }
}

export function arithmetic(
  left: ir.Expression,
  operator: ir.ArithmeticOperator,
  right: ir.Expression,
  kind: Kind = 'double',
): ir.Arithmetic {
  return { kind: 'arithmetic', operator, left, right, type: { kind } }
}

export function compare(
  left: ir.Expression,
  operator: ir.ComparisonOperator,
  right: ir.Expression,
): ir.Comparison {
  return { kind: 'comparison', operator, left, right, type: { kind: 'boolean' } }
}

export function logical(
  left: ir.Expression,
  operator: ir.LogicalOperator,
  right: ir.Expression,
): ir.Logical {
  return { kind: 'logical', operator, left, right, type: { kind: 'boolean' } }
}

export function not(operand: ir.Expression): ir.Not {
  return { kind: 'not', operand, type: { kind: 'boolean' } }
}

export function negate(operand: ir.Expression, kind: Kind = 'double'): ir.Negation {
  return { kind: 'negation', operand, type: { kind } }
}

export function choose(
  condition: ir.Expression,
  then: ir.Expression,
  otherwise: ir.Expression,
): ir.Conditional {
  return { kind: 'conditional', condition, then, else: otherwise, type: then.type }
}

export function local(name: string, type: Kind | ir.Type = 'double'): ir.LocalReference {
  return { kind: 'local', name, type: typeof type === 'string' ? { kind: type } : type }
}

export function list(elements: ir.Expression[], element: Kind = 'double'): ir.ArrayLiteral {
  return { kind: 'array', elements, type: arrayOf(element) }
}

export function arrayOf(kind: Kind): ir.ArrayType {
  return { kind: 'array', element: { kind } }
}

export function lengthOf(of: ir.Expression): ir.Length {
  return { kind: 'length', of, type: { kind: 'integer' } }
}

export function toDouble(value: ir.Expression, type: ir.Type = { kind: 'double' }): ir.Conversion {
  return { kind: 'convert', value, type }
}

export function append(target: ir.StateReference, value: ir.Expression): ir.Append {
  return { kind: 'append', target, value, span }
}

export function when(
  condition: ir.Expression,
  then: ir.View[],
  otherwise: ir.View[] = [],
): ir.When {
  return { kind: 'when', condition, then, else: otherwise, span }
}

export function button(label: string, ...action: ir.Statement[]): ir.Button {
  return {
    kind: 'button',
    label: { kind: 'literal', value: label, type: { kind: 'string' } },
    action,
    span,
  }
}

export function watch(parts: Partial<ir.Watcher> & Pick<ir.Watcher, 'source'>): ir.Watcher {
  return { value: undefined, previous: undefined, immediate: false, body: [], span, ...parts }
}

export function assign(
  target: ir.StateReference,
  operator: ir.AssignmentOperator,
  value: ir.Expression,
): ir.Assignment {
  return { kind: 'assign', target, operator, value, span }
}

export function declare(name: string, initial: ir.Expression): ir.State {
  return { name, type: initial.type, initial, span }
}

export function derive(name: string, value: ir.Expression): ir.Computed {
  return { name, type: value.type, value, span }
}

export function text(content: ir.Expression): ir.Text {
  return { kind: 'text', content, span }
}

export function stack(...children: ir.View[]): ir.Stack {
  return { kind: 'stack', axis: 'vertical', spacing: 0, children, span }
}

export function each(parts: Partial<ir.Each> & Pick<ir.Each, 'items' | 'item'>): ir.Each {
  return { kind: 'each', index: undefined, key: undefined, children: [], span, ...parts }
}

export function component(parts: Partial<ir.Component>): ir.Component {
  return {
    name: 'Example',
    state: [],
    computed: [],
    functions: [],
    watchers: [],
    view: stack(),
    span,
    ...parts,
  }
}

export function withoutSpans<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (key, inner) => (key === 'span' ? undefined : inner)))
}
