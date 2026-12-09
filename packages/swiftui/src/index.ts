import {
  byPosition,
  destinationComponents,
  type Backend,
  type Diagnostic,
  type OutputFile,
} from '@rafaelaugusto/typewing-ir'
import { packaged } from './emit/app.js'
import { component } from './emit/component.js'
import { sharedModel } from './emit/model.js'
import type { Whole } from './site.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module, { platform = 'mobile', app } = {}) {
    const diagnostics: Diagnostic[] = []
    const whole: Whole = {
      components: new Map(module.components.map((node) => [node.name, node])),
      models: new Map(module.models.map((node) => [node.name, node])),
      diagnostics,
      platform,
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
    const root = app && whole.components.get(app.root)
    if (app && !root) throw new Error(`${app.root} is not a component of the module`)
    const files = root ? packaged(app, root, sources, whole) : sources
    return { files: diagnostics.length > 0 ? [] : files, diagnostics: diagnostics.sort(byPosition) }
  },
}
