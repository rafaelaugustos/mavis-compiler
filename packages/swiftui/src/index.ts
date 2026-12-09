import {
  byPosition,
  destinationComponents,
  storagePlan,
  type Backend,
  type Diagnostic,
  type OutputFile,
} from '@rafaelaugusto/typewing-ir'
import { storageSource } from './emit/storage.js'
import { packaged } from './emit/app.js'
import { component } from './emit/component.js'
import { sharedModel } from './emit/model.js'
import type { Whole } from './site.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module, { platform = 'mobile', app } = {}) {
    const storage = storagePlan(module)
    const diagnostics: Diagnostic[] = [...storage.diagnostics]
    if (storage.enabled) {
      for (const node of [
        ...module.components,
        ...module.models,
        ...module.components.flatMap((c) => c.models),
      ]) {
        if (node.name === 'TypewingStorage')
          diagnostics.push({
            code: 'reserved-name',
            message: 'TypewingStorage is the generated persistence helper',
            span: node.span,
          })
      }
    }
    const whole: Whole = {
      components: new Map(module.components.map((node) => [node.name, node])),
      models: new Map(module.models.map((node) => [node.name, node])),
      diagnostics,
      platform,
      storedModels: storage.models,
    }
    const pushed = destinationComponents(module)
    const sources: OutputFile[] = [
      ...module.models.map((node) => ({
        path: `${node.name}.swift`,
        contents: sharedModel(node, whole),
      })),
      ...module.components.map((node) => ({
        path: `${node.name}.swift`,
        contents: component(node, whole, pushed.has(node.name)),
      })),
    ]
    if (storage.enabled)
      sources.push({
        path: 'TypewingStorage.swift',
        contents: storageSource(app?.identifier),
      })
    const root = app && whole.components.get(app.root)
    if (app && !root) throw new Error(`${app.root} is not a component of the module`)
    const files = root ? packaged(app, root, sources, whole) : sources
    return { files: diagnostics.length > 0 ? [] : files, diagnostics: diagnostics.sort(byPosition) }
  },
}
