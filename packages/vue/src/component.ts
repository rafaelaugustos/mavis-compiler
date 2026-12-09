import type * as ir from '@rafaelaugusto/typewing-ir'
import {
  Refusal,
  type AuthoredFile,
  type Models,
  type Project,
} from '@rafaelaugusto/typewing-typescript'
import type { Node } from '@rafaelaugusto/typewing-ui'
import { resolveView, type Placing } from '@rafaelaugusto/typewing-ui'
import { lowerSource } from './vue/component.js'
import type { Source } from './vue/source.js'
import type { Imported } from './vue/template.js'

/** A component whose tags have no meaning yet: what it declares, and what its template says. */
export interface Draft {
  declared: Omit<ir.Component, 'view'>
  root: Node
}

export function draftComponent(
  name: string,
  source: Source,
  project: Project,
  shared: Models,
  imported: Imported,
  diagnostics: ir.Diagnostic[],
): Draft | undefined {
  const lowered = lowerSource(source, project, shared, imported, diagnostics)
  if (!lowered) return undefined
  const { root, ...script } = lowered
  const { file } = source
  return { declared: { name, ...script, span: file.span(0, file.text.length) }, root }
}

/** Its views depend on the room it has where it is shown, so it is finished once that is known. */
export function finishComponent(draft: Draft, placing: Placing): ir.Component | undefined {
  const view = resolveView(draft.root, placing)
  return view && { ...draft.declared, view }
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
