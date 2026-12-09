import type { Diagnostic, Span } from '@typewing/ir'

/** Where emitted code comes from, for what the backend refuses there, and the locals in reach. */
export interface Site {
  span: Span
  diagnostics: Diagnostic[]
  locals: ReadonlySet<string>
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
