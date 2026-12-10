import type { Diagnostic } from '@rafaelaugusto/mavis-compiler-ir'

export function formatDiagnostic({ span, code, message }: Diagnostic): string {
  return `${span.file}:${span.start.line}:${span.start.column}: error: ${message} [${code}]`
}
