import type { Translation } from './expression.js'
import type { Module } from './module.js'
import type { Span } from './span.js'
import { storeComponent, visit, type Visitor } from './visit.js'

export const PLURAL_CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'] as const
export type PluralCategory = (typeof PLURAL_CATEGORIES)[number]

/** A text, or the forms of one that a count chooses between, with `other` among them. */
export type Translated = string | Readonly<Partial<Record<PluralCategory, string>>>

/** The texts of an app by language, each a BCP 47 tag as `en` or `pt-BR`, and by key. */
export interface Translations {
  /** The language of a person whose languages have no translation. */
  fallback: string
  languages: ReadonlyMap<string, ReadonlyMap<string, Translated>>
}

/** The names of the values a text writes, as `{count}`. */
export function placeholders(text: Translated): Set<string> {
  const texts = typeof text === 'string' ? [text] : Object.values(text)
  return new Set(texts.flatMap((one) => [...one.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!)))
}

/** Every `t(…)` of the components and stores of a module. */
export function translationsOf(module: Module): { node: Translation; span: Span }[] {
  const found: { node: Translation; span: Span }[] = []
  const visitor: Visitor = {
    expression(node) {
      if (node.kind === 'translate') found.push({ node, span: node.span })
    },
  }
  for (const component of module.components) visit(component, visitor)
  for (const store of module.stores ?? []) visit(storeComponent(store), visitor)
  return found
}

/** The keys of one language, each form of a plural as `key#one`, in the order of the keys. */
export function flatTexts(texts: ReadonlyMap<string, Translated>): [string, string][] {
  return [...texts].flatMap(([key, text]) =>
    typeof text === 'string'
      ? [[key, text] as [string, string]]
      : PLURAL_CATEGORIES.filter((category) => text[category] !== undefined).map(
          (category) => [`${key}#${category}`, text[category]!] as [string, string],
        ),
  )
}
