import type { Backend, Diagnostic, Frontend, OutputFile } from '@typewing/ir'
import { nativescriptVue } from '@typewing/nativescript-vue'
import { swiftui } from '@typewing/swiftui'

export interface CompileOptions {
  /** Diagnostics and generated files name sources relative to this directory. */
  root: string
  files: string[]
  frontend?: Frontend
  backend?: Backend
}

export interface CompileResult {
  files: OutputFile[]
  diagnostics: Diagnostic[]
}

export function compile({
  root,
  files,
  frontend = nativescriptVue,
  backend = swiftui,
}: CompileOptions): CompileResult {
  const lowered = frontend.lower({ root, files })
  if (lowered.diagnostics.length > 0) return { files: [], diagnostics: lowered.diagnostics }
  return backend.emit(lowered.module)
}
