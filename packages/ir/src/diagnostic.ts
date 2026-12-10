import type { Span } from './span.js'

export interface Diagnostic {
  code: string
  message: string
  span: Span
}

export function byPosition(first: { span: Span }, second: { span: Span }): number {
  const [a, b] = [first.span, second.span]
  return (
    a.file.localeCompare(b.file) || a.start.line - b.start.line || a.start.column - b.start.column
  )
}
