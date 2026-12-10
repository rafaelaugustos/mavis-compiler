import type * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { AuthoredFile } from '@rafaelaugusto/mavis-compiler-typescript'
import { readSheet, type Sheet } from '@rafaelaugusto/mavis-compiler-ui'
import { readOutline, type Outline } from './outline.js'
import { readSfc } from './sfc.js'
import { readTemplate, type TemplateNode } from './template-tree.js'
import { buildVirtualModule, type VirtualModule } from './virtual.js'

/** A component as it is read before any of it is typed. */
export interface Source {
  file: AuthoredFile
  path: string
  outline: Outline
  template: TemplateNode
  module: VirtualModule
  sheet: Sheet
}

export function readSource(
  file: AuthoredFile,
  path: string,
  diagnostics: ir.Diagnostic[],
  theme?: ir.ThemeVariables,
): Source | undefined {
  const sfc = readSfc(file)
  const outline = readOutline(file, sfc.script, diagnostics)
  const template = readTemplate(sfc.template, file, diagnostics)
  const sheet = readSheet(sfc.styles, file, diagnostics, theme)
  if (!template || diagnostics.length > 0) return undefined
  const module = buildVirtualModule(file, path, sfc.script, template, outline)
  return { file, path, outline, template, module, sheet }
}
