export type Type =
  { kind: 'integer' } | { kind: 'double' } | { kind: 'string' } | { kind: 'boolean' }

export function isNumeric(type: Type): boolean {
  return type.kind === 'integer' || type.kind === 'double'
}
