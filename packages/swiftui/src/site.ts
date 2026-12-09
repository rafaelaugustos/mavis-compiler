import type { Diagnostic, Span } from '@typewing/ir'

/** Where emitted code comes from, for whatever the backend has to refuse there. */
export interface Site {
  span: Span
  diagnostics: Diagnostic[]
}

export function at(site: Site, span: Span): Site {
  return { span, diagnostics: site.diagnostics }
}

export function refuse(site: Site, code: string, message: string): void {
  site.diagnostics.push({ code, message, span: site.span })
}
