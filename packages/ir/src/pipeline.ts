import type { Diagnostic } from './diagnostic.js'
import type { Module } from './module.js'

export interface FrontendInput {
  /** Spans name files relative to this directory. */
  root: string
  files: string[]
}

export interface FrontendResult {
  module: Module
  diagnostics: Diagnostic[]
}

export interface Frontend {
  name: string
  lower(input: FrontendInput): FrontendResult
}

export interface OutputFile {
  path: string
  contents: string
}

export interface BackendResult {
  files: OutputFile[]
  diagnostics: Diagnostic[]
}

export interface Backend {
  name: string
  emit(module: Module): BackendResult
}
