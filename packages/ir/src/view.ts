import type { Expression } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'

export type View = Stack | Text | Button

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
