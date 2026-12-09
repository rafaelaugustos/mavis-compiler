import type { Expression, StateReference } from './expression.js'
import type { Span } from './span.js'

export type Statement = Assignment | Append | Call | If

export type AssignmentOperator = '=' | '+=' | '-=' | '*=' | '/='

export interface Assignment {
  kind: 'assign'
  target: StateReference
  operator: AssignmentOperator
  value: Expression
  span: Span
}

export interface Append {
  kind: 'append'
  target: StateReference
  value: Expression
  span: Span
}

export interface Call {
  kind: 'call'
  function: string
  span: Span
}

export interface If {
  kind: 'if'
  condition: Expression
  then: Statement[]
  else: Statement[]
  span: Span
}
