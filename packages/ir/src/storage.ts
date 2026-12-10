import type { Diagnostic } from './diagnostic.js'
import type { Component, Model, Module } from './module.js'
import type { Span } from './span.js'
import type { Type } from './type.js'
import { controlRead } from './view.js'
import { visit, visitViews } from './visit.js'

/** Models needed to encode or decode a type, including nested lists and model fields. */
export function modelsForType(type: Type, declarations: Model[]): Set<Model> {
  const names = new Map(declarations.map((m) => [m.name, m]))
  const found = new Set<Model>()
  function include(t: Type): void {
    if (t.kind === 'array') return include(t.element)
    if (t.kind === 'map') return include(t.value)
    if (t.kind !== 'object') return
    const model = names.get(t.name)
    if (!model || found.has(model)) return
    found.add(model)
    model.fields.forEach((field) => include(field.type))
  }
  include(type)
  return found
}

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
  const owners = [
    ...module.components,
    ...(module.stores ?? []).map((store) => ({ ...store, models: [] as Model[], store: true })),
  ]
  for (const c of owners) {
    const available = new Map([...shared, ...c.models.map((m) => [m.name, m] as const)])
    for (const state of c.state) {
      const key = state.storageKey
      if (key === undefined) continue
      const refuse = (message: string) =>
        diagnostics.push({ code: 'invalid-storage', message, span: state.span })
      if (!key.trim() || keys.has(key)) refuse('Each stored state needs its own nonempty key')
      if (!('store' in c) && children.has(c.name))
        refuse(
          'Declare stored state in an app root and share it with child components through props',
        )
      keys.add(key)
      function include(type: Type, ancestors: Set<Model>): void {
        if (type.kind === 'array') return include(type.element, ancestors)
        if (type.kind === 'map') return include(type.value, ancestors)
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

/** Native serialization supports both disk storage and HTTP without requiring disk access for HTTP. */
export function serializationPlan(module: Module) {
  const storage = storagePlan(module)
  const models = new Set(storage.models)
  let http = false
  for (const c of module.components) {
    const include = (type: Type | undefined) => {
      if (type)
        for (const model of modelsForType(type, [...module.models, ...c.models])) models.add(model)
    }
    visit(c, {
      statement(n) {
        if (n.kind === 'http') {
          http = true
          include(n.body?.type)
          include(n.result)
        }
        if (n.kind === 'send') {
          http = true
          include(n.body?.type)
        }
      },
      expression(n) {
        if (n.kind !== 'fetch') return
        http = true
        include(n.body?.type)
        include(n.type)
      },
      view(n) {
        if (n.kind !== 'screen') return
        for (const r of n.requests ?? []) {
          http = true
          include(r.response && controlRead(r.response).type)
          include(r.body?.type)
        }
      },
    })
  }
  return { ...storage, models, http }
}

export function httpSlot(span: Span): string {
  return `__mvHttp${span.start.line}_${span.start.column}`
}

export function httpSlots(component: Component): Set<string> {
  const sites = new Set<string>()
  visit(component, {
    statement(n) {
      if (n.kind === 'http') sites.add(httpSlot(n.span))
    },
  })
  return sites
}
