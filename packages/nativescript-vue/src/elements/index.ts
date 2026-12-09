import type * as ir from '@typewing/ir'
import type { Node } from '../element.js'
import { button } from './button.js'
import { label } from './label.js'
import { ElementReader } from './reader.js'
import { stackLayout } from './stack-layout.js'
import { switchElement } from './switch.js'
import { textField } from './text-field.js'

type Definition = (element: ElementReader) => ir.View | undefined

const definitions = new Map<string, Definition>([
  ['StackLayout', stackLayout],
  ['Label', label],
  ['Button', button],
  ['TextField', textField],
  ['Switch', switchElement],
])

export function resolveView(node: Node, diagnostics: ir.Diagnostic[]): ir.View | undefined {
  const resolve = (child: Node) => resolveView(child, diagnostics)
  const all = (nodes: Node[]) => nodes.flatMap((child) => resolve(child) ?? [])
  if (node.kind === 'when') return { ...node, then: all(node.then), else: all(node.else) }
  if (node.kind === 'each') return { ...node, children: all(node.children) }
  if (node.kind === 'instance') return node

  const definition = definitions.get(node.tag)
  if (!definition) {
    diagnostics.push({
      code: 'unknown-element',
      message: `<${node.tag}> is not supported yet`,
      span: node.span,
    })
    return undefined
  }
  const reader = new ElementReader(node, diagnostics, resolve)
  const view = definition(reader)
  reader.finish()
  return view
}
