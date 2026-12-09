import { byPosition, type Backend, type Diagnostic } from '@typewing/ir'
import { component } from './emit/component.js'
import { sharedModel } from './emit/model.js'
import type { Whole } from './site.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module) {
    const diagnostics: Diagnostic[] = []
    const whole: Whole = {
      components: new Map(module.components.map((node) => [node.name, node])),
      models: new Map(module.models.map((node) => [node.name, node])),
      diagnostics,
    }
    const files = [
      ...module.models.map((node) => ({
        path: `${node.name}.swift`,
        contents: sharedModel(node, whole),
      })),
      ...module.components.map((node) => ({
        path: `${node.name}.swift`,
        contents: component(node, whole),
      })),
    ]
    return { files: diagnostics.length > 0 ? [] : files, diagnostics: diagnostics.sort(byPosition) }
  },
}
