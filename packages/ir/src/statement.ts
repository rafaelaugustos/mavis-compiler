import type { Expression, StateReference } from './expression.js'
import type { Span } from './span.js'

export type Statement = Assignment | Call

export type AssignmentOperator = '=' | '+=' | '-=' | '*=' | '/='

export interface Assignment {
  kind: 'assign'
  target: StateReference
  operator: AssignmentOperator
  value: Expression
  span: Span
}

export interface Call {
  kind: 'call'
  function: string
  span: Span
}
