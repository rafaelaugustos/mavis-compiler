import type * as ir from '@rafaelaugusto/typewing-ir'
import type { Node } from '../element.js'
import type { Sheet } from '../style/sheet.js'
import { datePicker, nativeList, picker } from './collections.js'
import { button, pressable } from './button.js'
import { tabs } from './tabs.js'
import { frame } from './frame.js'
import { glassContainer, glassView } from './glass.js'
import { gridLayout } from './grid-layout.js'
import { image, picture } from './image.js'
import { label } from './label.js'
import { page } from './page.js'
import { ElementReader } from './reader.js'
import { SCREEN, type Room } from './room.js'
import { scrollView } from './scroll-view.js'
import { stackLayout } from './stack-layout.js'
import { switchElement } from './switch.js'
import { form, progress } from './form.js'
import { textField } from './text-field.js'

type Definition = (element: ElementReader) => ir.View | undefined

const definitions = new Map<string, Definition>([
  ['Tabs', tabs],
  ['Navigation', frame],
  ['Screen', page],
  ['Scroll', scrollView],
  ['List', nativeList],
  ['Form', form],
  ['Progress', progress],
  ['Picker', picker],
  ['Stack', stackLayout],
  ['Column', (el) => stackLayout(el, 'vertical')],
  ['Row', (el) => stackLayout(el, 'horizontal')],
  [
    'Box',
    (el) => ({ kind: 'layers', children: el.children(SCREEN), style: el.box(), span: el.span }),
  ],
  ['Grid', gridLayout],
  ['GlassGroup', glassContainer],
  ['Glass', glassView],
  ['Text', label],
  ['Icon', image],
  ['Image', picture],
  ['DatePicker', datePicker],
  ['TextArea', textField],
  ['Button', button],
  ['Pressable', pressable],
  ['Input', textField],
  ['Toggle', switchElement],
])

/** What giving a meaning to the tags of a component goes by. */
export interface Placing {
  diagnostics: ir.Diagnostic[]
  sheet: Sheet
  /** What the views being resolved are offered by what holds them. */
  room: Room
  /** Whether what is being resolved is the root of its component. */
  isRoot: boolean
  /** Told of every component that is shown, since its views are laid out for the room it has. */
  shows(instance: ir.Instance, room: Room, screenSlot: boolean | 'tab'): void
}

export function resolveView(
  node: Node,
  placing: Placing,
  screenSlot: boolean | 'tab' = false,
): ir.View | undefined {
  const inside = { ...placing, isRoot: false }
  const all = (nodes: Node[]) => nodes.flatMap((child) => resolveView(child, inside) ?? [])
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
    placing.shows(node.shown, placing.room, screenSlot)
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
    resolve: (child, room, isRoot = false, slot = false) =>
      resolveView(child, { ...placing, room, isRoot }, slot),
  })
  const view = definition(reader)
  reader.finish()
  return view
}
