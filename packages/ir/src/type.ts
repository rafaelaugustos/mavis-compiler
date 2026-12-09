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

/** An object of a model, named here: one of the component's own or one of the module's. */
export interface ObjectType {
  kind: 'object'
  name: string
}

export function isNumeric(type: Type): boolean {
  return type.kind === 'integer' || type.kind === 'double'
}

/** The model of the objects that a value of the type is or has in it, when it has any. */
export function modelOf(type: Type): string | undefined {
  if (type.kind === 'array') return modelOf(type.element)
  return type.kind === 'object' ? type.name : undefined
}

/** Whether a value of the type is an object or has objects in it. */
export function holdsObjects(type: Type): boolean {
  return modelOf(type) !== undefined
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

export function describeType(type: Type): string {
  switch (type.kind) {
    case 'integer':
    case 'double':
      return 'a number'
    case 'string':
      return 'a string'
    case 'boolean':
      return 'a boolean'
    case 'array':
      return 'an array'
    case 'object':
      return `a ${type.name}`
  }
}
