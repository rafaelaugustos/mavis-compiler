import type * as ir from '@typewing/ir'

/** What a template says about one element, before its tag is given a meaning. */
export interface Element {
  tag: string
  attributes: Attribute[]
  events: Event[]
  children: Element[]
  span: ir.Span
}

export interface Attribute {
  name: string
  value: ir.Expression
  span: ir.Span
}

export interface Event {
  name: string
  action: ir.Statement[]
  span: ir.Span
}
