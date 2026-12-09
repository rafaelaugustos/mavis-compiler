import type { Expression, Place } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'
import type { Placement, Style } from './style.js'

export type View = Boxed | Instance | When | Each

/** A view that takes up room of its own, with a `style` that says how. */
export type Boxed = Stack | Text | Button | TextInput | Toggle

export type Axis = 'vertical' | 'horizontal'

/**
 * Its children one after another from the start of its axis. Across the axis, each has the whole
 * of the stack for room. One that fills along the axis takes what the others leave, in equal
 * shares when several do.
 */
export interface Stack {
  kind: 'stack'
  axis: Axis
  /** In points. */
  spacing: number
  children: View[]
  style: Style
  span: Span
}

export interface Text {
  kind: 'text'
  content: Expression
  /** Where its lines stand when it is wider than they are. */
  alignment: Placement
  /** Whether it goes on to another line when one is not enough. Cut short at the end otherwise. */
  wraps: boolean
  style: Style
  span: Span
}

/** Its label stands in its middle when it is larger than the label, and all of it can be pressed. */
export interface Button {
  kind: 'button'
  label: Expression
  action: Statement[]
  style: Style
  span: Span
}

/** One line of text that the user edits, kept in `text` as they type. */
export interface TextInput {
  kind: 'input'
  text: Place
  /** What it shows while it is empty. */
  hint: Expression
  style: Style
  span: Span
}

/** A switch that shows `on` and changes it when flipped. */
export interface Toggle {
  kind: 'toggle'
  on: Place
  style: Style
  span: Span
}

/**
 * Another component of the module, shown here with the props it is given. It has the room that
 * the views it puts here are styled for.
 */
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
