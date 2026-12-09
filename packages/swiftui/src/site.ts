import type { Component, Diagnostic, Span } from '@typewing/ir'

/** Where emitted code comes from, for what the backend refuses there, and the names in reach. */
export interface Site {
  span: Span
  diagnostics: Diagnostic[]
  /** The components of the module, each of which is a view that another can show. */
  components: ReadonlyMap<string, Component>
  locals: ReadonlySet<string>
  /** The functions that give a result, which Swift wants used or dropped in so many words. */
  results: ReadonlySet<string>
  /** Whether a `{` is to follow, which a closure written after its call would be taken for. */
  beforeBrace: boolean
}

export function before(site: Site, beforeBrace: boolean): Site {
  return site.beforeBrace === beforeBrace ? site : { ...site, beforeBrace }
}

export function at(site: Site, span: Span): Site {
  return { ...site, span }
}

export function binding(site: Site, names: (string | undefined)[]): Site {
  const bound = names.filter((name) => name !== undefined)
  return { ...site, locals: new Set([...site.locals, ...bound]) }
}

export function refuse(site: Site, code: string, message: string): void {
  site.diagnostics.push({ code, message, span: site.span })
}
