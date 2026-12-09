import type { Expression, Place } from './expression.js'
import type { Span } from './span.js'

export type Statement = Assignment | Append | Call | If | Return

export type AssignmentOperator = '=' | '+=' | '-=' | '*=' | '/='

export interface Assignment {
  kind: 'assign'
  target: Place
  operator: AssignmentOperator
  value: Expression
  span: Span
}

export interface Append {
  kind: 'append'
  target: Place
  value: Expression
  span: Span
}

/** Runs a function for what it does. Any result it has is dropped. */
export interface Call {
  kind: 'call'
  function: string
  arguments: Expression[]
  span: Span
}

export interface If {
  kind: 'if'
  condition: Expression
  then: Statement[]
  else: Statement[]
  span: Span
}

/** Ends the function or the handler it is in. `value` is the function's result, when it has one. */
export interface Return {
  kind: 'return'
  value: Expression | undefined
  span: Span
}
