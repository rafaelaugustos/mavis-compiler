import type * as ir from '@typewing/ir'
import { Refusal, type AuthoredFile, type Models, type Project } from '@typewing/typescript'
import { resolveView } from './elements/index.js'
import { lowerSource } from './vue/component.js'
import type { Source } from './vue/source.js'
import type { Imported } from './vue/template.js'

export function lowerComponent(
  name: string,
  source: Source,
  project: Project,
  shared: Models,
  imported: Imported,
  diagnostics: ir.Diagnostic[],
): ir.Component | undefined {
  const lowered = lowerSource(source, project, shared, imported, diagnostics)
  if (!lowered) return undefined
  const { root, ...script } = lowered
  const view = resolveView(root, diagnostics)
  const { file } = source
  return view && { name, ...script, view, span: file.span(0, file.text.length) }
}

export function componentName(file: AuthoredFile): string {
  const base = file.path.slice(file.path.lastIndexOf('/') + 1).replace(/\.vue$/, '')
  const name = base
    .split(/[^A-Za-z0-9]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  if (/^[A-Z]/.test(name)) return name
  throw new Refusal({
    code: 'unsupported-name',
    message: `${base} cannot name a component: it has to start with a letter`,
    span: file.span(0, 0),
  })
}
