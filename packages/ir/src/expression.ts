import type { ArrayType, Type } from './type.js'

export type Expression =
  | Literal
  | StateReference
  | ComputedReference
  | LocalReference
  | Arithmetic
  | Negation
  | Comparison
  | Logical
  | Not
  | Conditional
  | ArrayLiteral
  | Length
  | Interpolation
  | Conversion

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

export interface ComputedReference {
  kind: 'computed'
  name: string
  type: Type
}

/** A name bound by what surrounds the expression: the item of an `each`, a watcher's value. */
export interface LocalReference {
  kind: 'local'
  name: string
  type: Type
}

export type ArithmeticOperator = '+' | '-' | '*' | '/'

export interface Arithmetic {
  kind: 'arithmetic'
  operator: ArithmeticOperator
  left: Expression
  right: Expression
  type: Type
}

export interface Negation {
  kind: 'negation'
  operand: Expression
  type: Type
}

export type ComparisonOperator = '==' | '!=' | '<' | '<=' | '>' | '>='

/** Both sides have the same type. Only numbers are ordered. */
export interface Comparison {
  kind: 'comparison'
  operator: ComparisonOperator
  left: Expression
  right: Expression
  type: { kind: 'boolean' }
}

export type LogicalOperator = '&&' | '||'

export interface Logical {
  kind: 'logical'
  operator: LogicalOperator
  left: Expression
  right: Expression
  type: { kind: 'boolean' }
}

export interface Not {
  kind: 'not'
  operand: Expression
  type: { kind: 'boolean' }
}

export interface Conditional {
  kind: 'conditional'
  condition: Expression
  then: Expression
  else: Expression
  type: Type
}

export interface ArrayLiteral {
  kind: 'array'
  elements: Expression[]
  type: ArrayType
}

/** How many elements an array has, or how many UTF-16 code units a string has. */
export interface Length {
  kind: 'length'
  of: Expression
  type: { kind: 'integer' }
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
