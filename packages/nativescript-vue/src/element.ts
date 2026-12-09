import type * as ir from '@typewing/ir'

/** What a template says, before any of its tags is given a meaning. */
export type Node = Element | When | Each

export interface Element {
  kind: 'element'
  tag: string
  attributes: Attribute[]
  events: Event[]
  /** What `v-model` keeps the element's value in. */
  model: Model | undefined
  children: Node[]
  span: ir.Span
}

export interface Model {
  /** Missing when it was refused, so the element is not told that it has no `v-model`. */
  place: ir.Place | undefined
  span: ir.Span
}

export type When = Omit<ir.When, 'then' | 'else'> & { then: Node[]; else: Node[] }

export type Each = Omit<ir.Each, 'children'> & { children: Node[] }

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
