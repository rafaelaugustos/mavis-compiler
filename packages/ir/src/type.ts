export type Type =
  { kind: 'integer' } | { kind: 'double' } | { kind: 'string' } | { kind: 'boolean' } | ArrayType

export interface ArrayType {
  kind: 'array'
  element: Type
}

export function isNumeric(type: Type): boolean {
  return type.kind === 'integer' || type.kind === 'double'
}
