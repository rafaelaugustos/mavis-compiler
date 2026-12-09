import type * as ir from '@typewing/ir'
import type { Node } from '../element.js'
import type { Sheet } from '../style/sheet.js'
import { button } from './button.js'
import { gridLayout } from './grid-layout.js'
import { label } from './label.js'
import { ElementReader } from './reader.js'
import type { Room } from './room.js'
import { stackLayout } from './stack-layout.js'
import { switchElement } from './switch.js'
import { textField } from './text-field.js'

type Definition = (element: ElementReader) => ir.View | undefined

const definitions = new Map<string, Definition>([
  ['StackLayout', stackLayout],
  ['GridLayout', gridLayout],
  ['Label', label],
  ['Button', button],
  ['TextField', textField],
  ['Switch', switchElement],
])

/** What giving a meaning to the tags of a component goes by. */
export interface Placing {
  diagnostics: ir.Diagnostic[]
  sheet: Sheet
  /** What the views being resolved are offered by what holds them. */
  room: Room
  /** Told of every component that is shown, since its views are laid out for the room it has. */
  shows(instance: ir.Instance, room: Room): void
}

export function resolveView(node: Node, placing: Placing): ir.View | undefined {
  const all = (nodes: Node[]) => nodes.flatMap((child) => resolveView(child, placing) ?? [])
  if (node.kind === 'when') return { ...node, then: all(node.then), else: all(node.else) }
  if (node.kind === 'each') return { ...node, children: all(node.children) }
  if (node.kind === 'instance') {
    for (const { name, span } of node.attributes) {
      placing.diagnostics.push({
        code: 'unknown-prop',
        message: `${name} is not a prop of ${node.shown.component}`,
        span,
      })
    }
    placing.shows(node.shown, placing.room)
    return node.shown
  }

  const definition = definitions.get(node.tag)
  if (!definition) {
    placing.diagnostics.push({
      code: 'unknown-element',
      message: `<${node.tag}> is not supported yet`,
      span: node.span,
    })
    return undefined
  }
  const reader = new ElementReader(node, {
    ...placing,
    resolve: (child, room) => resolveView(child, { ...placing, room }),
  })
  const view = definition(reader)
  reader.finish()
  return view
}
