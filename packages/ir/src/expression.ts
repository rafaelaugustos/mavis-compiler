import type { Type } from './type.js'

export type Expression = Literal | StateReference | Binary | Interpolation | Conversion

export interface Literal {
  kind: 'literal'
  value: number | string | boolean
  type: Type
}

export interface StateReference {
  kind: 'state'
  name: string
  type: Type
}

export type ArithmeticOperator = '+' | '-' | '*' | '/'

export interface Binary {
  kind: 'binary'
  operator: ArithmeticOperator
  left: Expression
  right: Expression
  type: Type
}

/** Each part that is not a string becomes text the way JavaScript's `String()` converts it. */
export interface Interpolation {
  kind: 'interpolation'
  parts: Expression[]
  type: { kind: 'string' }
}

export interface Conversion {
  kind: 'convert'
  value: Expression
  type: Type
}
