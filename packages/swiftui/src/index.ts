import type { Backend, Diagnostic } from '@typewing/ir'
import { component } from './emit/component.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module) {
    const diagnostics: Diagnostic[] = []
    const files = module.components.map((node) => ({
      path: `${node.name}.swift`,
      contents: component(node, diagnostics),
    }))
    return { files: diagnostics.length > 0 ? [] : files, diagnostics }
  },
}
