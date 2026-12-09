export type Type =
  | { kind: 'integer' }
  | { kind: 'double' }
  | { kind: 'string' }
  | { kind: 'boolean' }
  | ArrayType
  | ObjectType

export interface ArrayType {
  kind: 'array'
  element: Type
}

/** An object of one of the component's models, named here. */
export interface ObjectType {
  kind: 'object'
  name: string
}

export function isNumeric(type: Type): boolean {
  return type.kind === 'integer' || type.kind === 'double'
}

/** Whether a value of the type is an object or has objects in it. */
export function holdsObjects(type: Type): boolean {
  return type.kind === 'array' ? holdsObjects(type.element) : type.kind === 'object'
}

/** Whether two types hold the same values, an integer being a number like a double. */
export function sameType(first: Type, second: Type): boolean {
  if (isNumeric(first) && isNumeric(second)) return true
  if (first.kind === 'array' && second.kind === 'array') {
    return sameType(first.element, second.element)
  }
  if (first.kind === 'object' && second.kind === 'object') return first.name === second.name
  return first.kind === second.kind
}
