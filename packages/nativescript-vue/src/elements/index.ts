import type * as ir from '@typewing/ir'
import type { Element } from '../element.js'
import { button } from './button.js'
import { label } from './label.js'
import { ElementReader } from './reader.js'
import { stackLayout } from './stack-layout.js'

type Definition = (element: ElementReader) => ir.View

const definitions = new Map<string, Definition>([
  ['StackLayout', stackLayout],
  ['Label', label],
  ['Button', button],
])

export function resolveView(element: Element, diagnostics: ir.Diagnostic[]): ir.View | undefined {
  const definition = definitions.get(element.tag)
  if (!definition) {
    diagnostics.push({
      code: 'unknown-element',
      message: `<${element.tag}> is not supported yet`,
      span: element.span,
    })
    return undefined
  }
  const reader = new ElementReader(element, diagnostics, (child) => resolveView(child, diagnostics))
  const view = definition(reader)
  reader.finish()
  return view
}
