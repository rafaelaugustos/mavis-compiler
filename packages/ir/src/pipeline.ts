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

/** What makes an app of a module. */
export interface App {
  /** What it is called, in letters and digits. */
  name: string
  /** The component it opens on, which is given nothing. */
  root: string
  /** What tells it from every other app on a device, as in `com.example.expenses`. */
  identifier: string
}

export interface Backend {
  name: string
  /** With an app, the files are a project of the target, which opens on the app's component. */
  emit(module: Module, app?: App): BackendResult
}
