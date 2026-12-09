import type { Diagnostic } from './diagnostic.js'
import type { Model, Module } from './module.js'
import type { Type } from './type.js'
import { visitViews } from './visit.js'

/** Persist value trees. A single app-level owner supplies shared values to its children. */
export function storagePlan(module: Module) {
  const models = new Set<Model>()
  const diagnostics: Diagnostic[] = []
  const keys = new Set<string>()
  const children = new Set<string>()
  for (const c of module.components)
    visitViews([c.view], {
      view(n) {
        if (n.kind === 'instance') children.add(n.component)
      },
    })
  const shared = new Map(module.models.map((m) => [m.name, m]))
  for (const c of module.components) {
    const available = new Map([...shared, ...c.models.map((m) => [m.name, m] as const)])
    for (const state of c.state) {
      const key = state.storageKey
      if (key === undefined) continue
      const refuse = (message: string) =>
        diagnostics.push({ code: 'invalid-storage', message, span: state.span })
      if (!key.trim() || keys.has(key)) refuse('Each stored state needs its own nonempty key')
      if (children.has(c.name))
        refuse(
          'Declare stored state in an app root and share it with child components through props',
        )
      keys.add(key)
      function include(type: Type, ancestors: Set<Model>): void {
        if (type.kind === 'array') return include(type.element, ancestors)
        if (type.kind !== 'object') return
        const model = available.get(type.name)
        if (!model || ancestors.has(model)) {
          refuse('Stored models must form a finite tree of known fields')
          return
        }
        if (models.has(model)) return
        const next = new Set(ancestors).add(model)
        for (const field of model.fields) include(field.type, next)
        models.add(model)
      }
      include(state.type, new Set())
    }
  }
  return { models, diagnostics, enabled: keys.size > 0 }
}
