import type * as ir from '@typewing/ir'
import {
  changingReads,
  narrowIntegers,
  Refusal,
  sharedArrays,
  type AuthoredFile,
} from '@typewing/typescript'
import { resolveView } from './elements/index.js'
import { lowerSfc } from './vue/component.js'

export function lowerComponent(
  file: AuthoredFile,
  path: string,
  diagnostics: ir.Diagnostic[],
): ir.Component | undefined {
  const name = componentName(file)
  const lowered = lowerSfc(file, path, diagnostics)
  if (!lowered) return undefined
  const view = resolveView(lowered.root, diagnostics)
  if (!view) return undefined
  const component: ir.Component = {
    name,
    models: lowered.models,
    state: lowered.state,
    computed: lowered.computed,
    functions: lowered.functions,
    watchers: lowered.watchers,
    effects: lowered.effects,
    view,
    span: file.span(0, file.text.length),
  }
  diagnostics.push(...sharedArrays(component), ...changingReads(component))
  return narrowIntegers(component)
}

function componentName(file: AuthoredFile): string {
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
