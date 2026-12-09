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

export function member(name: string, site: Site): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    refuse(site, 'unsupported-name', `${name} cannot be a Swift name`)
  } else if (VIEW_MEMBERS.has(name)) {
    refuse(site, 'reserved-name', `${name} is taken by the SwiftUI view itself`)
  }
  return identifier(name)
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
