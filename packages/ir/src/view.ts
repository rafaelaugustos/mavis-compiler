import type { Expression } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'

export type View = Stack | Text | Button | When | Each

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
