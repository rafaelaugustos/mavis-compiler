import type { Diagnostic } from './diagnostic.js'
import type { Picture } from './view.js'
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
  /** Binary assets are carried as base64; text is UTF-8 by default. */
  encoding?: 'base64'
  executable?: boolean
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

/** Where what is written runs: in the hand or on a desk. A backend says what each is for it. */
export type Platform = 'mobile' | 'desktop'

/** Packaged image bytes resolved relative to the component declaring each asset. */
export type ImageAssets = ReadonlyMap<Picture | { path: string }, OutputFile>

export interface EmitOptions {
  assets?: ImageAssets
  /** Mobile, when it is not said. */
  platform?: Platform
  /** With an app, the files are a project of the target, which opens on the app's component. */
  app?: App
}

export interface Backend {
  name: string
  emit(module: Module, options?: EmitOptions): BackendResult
}
