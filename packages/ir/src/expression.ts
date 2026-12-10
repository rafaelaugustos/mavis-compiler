import type { ArrayType, ObjectType, Type } from './type.js'

export type Expression =
  | Literal
  | FreshIdentity
  | StateReference
  | ComputedReference
  | PropReference
  | LocalReference
  | Arithmetic
  | Negation
  | Comparison
  | Logical
  | Not
  | Conditional
  | ArrayLiteral
  | Concatenation
  | Sequence
  | Traversal
  | Fold
  | Search
  | ObjectLiteral
  | Member
  | Invocation
  | ClockPart
  | Subscript
  | Length
  | Interpolation
  | Conversion
  | Rewriting
  | Match
  | Parse
  | Fixed
  | IsNaN
  | Rounding
  | Magnitude

export interface Literal {
  kind: 'literal'
  value: number | string | boolean
  type: Type
}

/** A new opaque identity for a reference represented by a native value type. */
export interface FreshIdentity {
  kind: 'freshIdentity'
  type: { kind: 'string' }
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

export interface PropReference {
  kind: 'prop'
  name: string
  type: Type
}

/** A name bound by what surrounds the expression: a parameter, a variable, the item of an `each`. */
export interface LocalReference {
  kind: 'local'
  name: string
  type: Type
}

export interface ClockPart {
  kind: 'clockPart'
  part: 'year' | 'month' | 'day' | 'hour' | 'minute'
  type: { kind: 'integer' }
}

export interface Subscript {
  kind: 'subscript'
  of: Expression
  index: Expression
  /** JS fallback is evaluated only when the index is absent. */
  fallback?: Expression
  type: Type
}

export type ArithmeticOperator = '+' | '-' | '*' | '/' | '%' | 'modulo'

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

/** Arrays put end to end into a new one. */
export interface Concatenation {
  kind: 'concat'
  parts: Expression[]
  type: ArrayType
}

/** The whole numbers from 1 to `count`, in order. */
export interface Sequence {
  kind: 'sequence'
  count: Expression
  type: ArrayType
}

export type TraversalMethod = 'filter' | 'map' | 'some' | 'every' | 'findIndex'

/**
 * One of JavaScript's array methods that hand every element, in order, to a function: the
 * elements it accepts, what it gives for each, whether it accepts any or all of them, or the
 * position of the first it accepts, which is -1 when it accepts none.
 */
export interface Traversal {
  kind: 'traverse'
  method: TraversalMethod
  of: Expression
  /** The local that holds the element. */
  item: string
  /** The local that holds the element's position, counted from 0. */
  index: string | undefined
  /** What the function gives back for one element. */
  body: Expression
  type: Type
}

/**
 * JavaScript's `reduce` with a value to start from: what the elements of an array come to, taken
 * in order, each with what the ones before it came to. It is that first value for an empty array.
 */
export interface Fold {
  kind: 'fold'
  of: Expression
  initial: Expression
  /** The local that holds what the elements before came to. */
  total: string
  /** The local that holds the element. */
  item: string
  /** What the function gives back for one element, which is the total for the next. */
  body: Expression
  type: Type
}

/**
 * Whether a value is among the elements of an array, or the position where it first is, which
 * is -1 when it is nowhere. Two objects are the same when they are one object.
 */
export interface Search {
  kind: 'search'
  method: 'includes' | 'indexOf'
  of: Expression
  value: Expression
  type: Type
}

/** A new object, with a value for every field of its model, in the model's order. */
export interface ObjectLiteral {
  kind: 'object'
  fields: FieldValue[]
  type: ObjectType
}

export interface FieldValue {
  name: string
  value: Expression
}

export interface Member {
  kind: 'member'
  of: Expression
  name: string
  type: Type
}

/** What a function that has a result gives for these arguments. */
export interface Invocation {
  kind: 'invoke'
  function: string
  arguments: Expression[]
  type: Type
}

/**
 * What holds a value that can be replaced: a state, a variable, a field of an object, or a bound
 * prop, which hands the value to the place it was given.
 */
export type Place = StateReference | LocalReference | Member | PropReference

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

/**
 * A string as one of JavaScript's methods gives it back: without the white space at its ends, or
 * with its letters in one case.
 */
export interface Rewriting {
  kind: 'rewrite'
  method: 'trim' | 'toUpperCase' | 'toLowerCase'
  of: Expression
  type: { kind: 'string' }
}

/** Whether a string has another in it, at its start or at its end. Every string has the empty one. */
export interface Match {
  kind: 'match'
  method: 'includes' | 'startsWith' | 'endsWith'
  of: Expression
  value: Expression
  type: { kind: 'boolean' }
}

/** The number that a string spells, as JavaScript's `Number()` reads it: NaN when it spells none. */
export interface Parse {
  kind: 'parse'
  text: Expression
  type: { kind: 'double' }
}

/** A number written with so many digits after the point, as `toFixed` writes it. */
export interface Fixed {
  kind: 'fixed'
  value: Expression
  /** From 0 to 100. */
  digits: number
  type: { kind: 'string' }
}

export interface IsNaN {
  kind: 'isNaN'
  operand: Expression
  type: { kind: 'boolean' }
}

export type RoundingMethod = 'round' | 'floor' | 'ceil' | 'trunc'

/**
 * A number that may have a fraction brought to a whole one, as JavaScript's `Math` brings it:
 * `round` takes a number halfway between two whole ones up. It stays a double, which holds what
 * no integer does.
 */
export interface Rounding {
  kind: 'round'
  method: RoundingMethod
  operand: Expression
  type: { kind: 'double' }
}

/** A number without its sign. */
export interface Magnitude {
  kind: 'abs'
  operand: Expression
  type: Type
}
