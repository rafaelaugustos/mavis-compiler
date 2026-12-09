import { byPosition, type Backend, type Diagnostic } from '@typewing/ir'
import { component } from './emit/component.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module) {
    const diagnostics: Diagnostic[] = []
    const components = new Map(module.components.map((node) => [node.name, node]))
    const files = module.components.map((node) => ({
      path: `${node.name}.swift`,
      contents: component(node, components, diagnostics),
    }))
    return { files: diagnostics.length > 0 ? [] : files, diagnostics: diagnostics.sort(byPosition) }
  },
}
