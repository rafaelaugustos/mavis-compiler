import type { Expression, Place } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'

export type View = Stack | Text | Button | TextInput | Toggle | Instance | When | Each

export interface Stack {
  kind: 'stack'
  axis: 'vertical' | 'horizontal'
  /** In points. */
  spacing: number
  children: View[]
  span: Span
}

export interface Text {
  kind: 'text'
  content: Expression
  span: Span
}

export interface Button {
  kind: 'button'
  label: Expression
  action: Statement[]
  span: Span
}

/** One line of text that the user edits, kept in `text` as they type. */
export interface TextInput {
  kind: 'input'
  text: Place
  /** What it shows while it is empty. */
  hint: Expression
  span: Span
}

/** A switch that shows `on` and changes it when flipped. */
export interface Toggle {
  kind: 'toggle'
  on: Place
  span: Span
}

/** Another component of the module, shown here with the props it is given. */
export interface Instance {
  kind: 'instance'
  component: string
  props: Argument[]
  handlers: Handler[]
  span: Span
}

export interface Argument {
  name: string
  value: Expression
}

/** What to run when the component shown raises an event. */
export interface Handler {
  event: string
  /** The locals that hold the event's values, in their order, for as many as the body names. */
  parameters: string[]
  body: Statement[]
}

export interface When {
  kind: 'when'
  condition: Expression
  then: View[]
  else: View[]
  span: Span
}

/** Its children once for every element of `items`, which is an array. */
export interface Each {
  kind: 'each'
  items: Expression
  /** The local that holds the element. */
  item: string
  /** The local that holds the element's position, counted from 0. */
  index: string | undefined
  /** What tells one element from another between updates. Their positions, when absent. */
  key: Expression | undefined
  children: View[]
  span: Span
}
