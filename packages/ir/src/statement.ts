import type { Expression, Place } from './expression.js'
import type { Span } from './span.js'
import type { Handler, HttpRequest } from './view.js'
import type { Type } from './type.js'

export type Statement =
  Let | Assignment | Append | Remove | Call | Emit | If | Return | HttpCall | CountedLoop

export interface CountedLoop {
  kind: 'loop'
  variable: Let
  condition: Expression
  step: Assignment
  body: Statement[]
  span: Span
}

/** A variable: a name for a value, in reach of the statements that follow it in its body. */
export interface Let {
  kind: 'let'
  name: string
  type: Type
  value: Expression
  /** Whether it is given another value later, or holds an array that is changed in place. */
  mutable: boolean
  span: Span
}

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

/**
 * Takes `count` elements out of an array, from the position `start` on, as JavaScript's `splice`
 * does: a `start` below zero counts from the end, and what falls outside the array is left out.
 */
export interface Remove {
  kind: 'remove'
  target: Place
  start: Expression
  count: Expression
  span: Span
}

/** Runs a function for what it does. Any result it has is dropped. */
export interface Call {
  kind: 'call'
  function: string
  arguments: Expression[]
  span: Span
}

/** Tells whoever shows the component that an event of its own happened. */
export interface Emit {
  kind: 'emit'
  event: string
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

/** Starts one native exchange immediately, scoped to this call site and component instance. */
export interface HttpCall {
  kind: 'http'
  method: HttpRequest['method']
  url: Expression
  query?: Expression
  body?: Expression
  result?: Type
  handlers: Handler[]
  span: Span
}
