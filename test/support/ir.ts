import type * as ir from '@typewing/ir'

type Kind = ir.Type['kind']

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

export function state(name: string, kind: Kind = 'double'): ir.StateReference {
  return { kind: 'state', name, type: { kind } }
}

export function binary(
  left: ir.Expression,
  operator: ir.ArithmeticOperator,
  right: ir.Expression,
  kind: Kind = 'double',
): ir.Binary {
  return { kind: 'binary', operator, left, right, type: { kind } }
}

export function toDouble(value: ir.Expression): ir.Conversion {
  return { kind: 'convert', value, type: { kind: 'double' } }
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

export function text(content: ir.Expression): ir.Text {
  return { kind: 'text', content, span }
}

export function component(parts: Partial<ir.Component>): ir.Component {
  return {
    name: 'Example',
    state: [],
    functions: [],
    view: { kind: 'stack', axis: 'vertical', spacing: 0, children: [], span },
    span,
    ...parts,
  }
}

export function withoutSpans<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (key, inner) => (key === 'span' ? undefined : inner)))
}
