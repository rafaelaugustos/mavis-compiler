import type { Type } from '@typewing/ir'
import { refuse, type Site } from './site.js'

const KEYWORDS = new Set([
  'Any',
  'Self',
  'as',
  'associatedtype',
  'defer',
  'deinit',
  'extension',
  'fallthrough',
  'fileprivate',
  'func',
  'guard',
  'init',
  'inout',
  'internal',
  'is',
  'nil',
  'open',
  'operator',
  'precedencegroup',
  'protocol',
  'repeat',
  'rethrows',
  'self',
  'struct',
  'subscript',
  'throws',
  'typealias',
  'where',
])

const VIEW_MEMBERS = new Set(['body'])

const USED_TYPES = new Set([
  'AnyHashable',
  'Array',
  'Bindable',
  'Bool',
  'Button',
  'Double',
  'ForEach',
  'Group',
  'HStack',
  'Int',
  'ObjectIdentifier',
  'Observable',
  'State',
  'String',
  'Text',
  'TextField',
  'Toggle',
  'VStack',
  'View',
])
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

const ESCAPES = new Map([
  ['\\', '\\\\'],
  ['"', '\\"'],
  ['\n', '\\n'],
  ['\r', '\\r'],
  ['\t', '\\t'],
  ['\0', '\\0'],
])

export function identifier(name: string): string {
  return KEYWORDS.has(name) ? `\`${name}\`` : name
}

/** A name that a closure binds. */
export function local(name: string, site: Site): string {
  if (!NAME.test(name) || name === '_') {
    refuse(site, 'unsupported-name', `${name} cannot be a Swift name`)
  }
  return identifier(name)
}

/** A name that the view declares. */
export function member(name: string, site: Site): string {
  if (VIEW_MEMBERS.has(name)) {
    refuse(site, 'reserved-name', `${name} is taken by the SwiftUI view itself`)
  }
  return local(name, site)
}

/** A type that the view declares inside itself, where it would hide one of the same name. */
export function nested(name: string, site: Site): string {
  if (USED_TYPES.has(name)) {
    refuse(site, 'reserved-name', `${name} is a type that the generated view itself uses`)
  }
  return local(name, site)
}

/** A member of the view where it is used, since a local of the same name would hide it. */
export function owned(name: string, site: Site): string {
  return site.locals.has(name) ? `self.${identifier(name)}` : identifier(name)
}

export function typeName(type: Type): string {
  switch (type.kind) {
    case 'integer':
      return 'Int'
    case 'double':
      return 'Double'
    case 'string':
      return 'String'
    case 'boolean':
      return 'Bool'
    case 'array':
      return `[${typeName(type.element)}]`
    case 'object':
      return identifier(type.name)
  }
}

export function escaped(text: string): string {
  return text.replace(
    /[\\"\u0000-\u001f\u007f]/g,
    (character) =>
      ESCAPES.get(character) ?? `\\u{${character.codePointAt(0)!.toString(16).toUpperCase()}}`,
  )
}

export function doubleLiteral(value: number): string {
  const text = String(value)
  return /^-?\d+$/.test(text) ? `${text}.0` : text
}
