import * as ir from '@rafaelaugusto/typewing-ir'
import type { Element, Node } from '../element.js'
import type { ElementReader } from './reader.js'
import { isSymbol } from './image.js'
import { SCREEN } from './room.js'

const CODE = 'unsupported-page'

const ACTIONS: readonly ir.StandardAction[] = [
  'done',
  'cancel',
  'edit',
  'save',
  'add',
  'compose',
  'reply',
  'share',
  'organize',
  'bookmarks',
  'search',
  'refresh',
  'stop',
  'camera',
  'trash',
  'play',
  'pause',
  'rewind',
  'fastForward',
  'undo',
  'redo',
  'close',
]
const EMPTY: ir.Bar = { title: ir.text(''), isLarge: false, items: [] }

/** Show a toolbar with a title or actions unless the screen overrides its visibility. */
export function page(element: ElementReader): ir.Screen | undefined {
  if (!element.isRoot) {
    element.refuse(
      CODE,
      'A Screen is a screen: it is the root of its component and of nothing else',
    )
  }
  const hidden = element.boolean('toolbarHidden')
  const background = element.background()
  const tagged = (child: Node): child is Element =>
    child.kind === 'element' && child.tag === 'Toolbar'
  const nodes = element.nodes()
  const bars = nodes.filter(tagged)
  const [content, ...others] = nodes.filter((child) => !tagged(child))
  for (const extra of [...bars.slice(1), ...others]) {
    element.report({
      code: 'unexpected-children',
      message: 'A Screen holds one Toolbar and one element: put the others in a layout',
      span: extra.span,
    })
  }
  const [declared] = bars
  const bar = declared ? actionBar(element.part(declared)) : EMPTY
  const isEmpty = bar.items.length === 0 && bar.title.kind === 'literal' && bar.title.value === ''
  const isShown = hidden === undefined ? !isEmpty : !hidden
  const held = content && element.place(content, SCREEN)
  if (!content) element.refuse(CODE, 'A Screen needs something to show under its bar')
  return (
    held && {
      kind: 'screen',
      bar: isShown ? bar : undefined,
      background,
      content: held,
      span: element.span,
    }
  )
}

function actionBar(element: ElementReader): ir.Bar {
  const title = ir.interpolate([element.attribute('title') ?? ir.text('')])
  const isLarge = element.boolean('largeTitle') ?? false
  const items = barEntries(element, element.nodes())
  element.finish()
  return { title, isLarge, items }
}

/** The items of a bar as they are written, each of which may be under `v-if`. */
function barEntries(bar: ElementReader, nodes: Node[]): ir.BarEntry[] {
  return nodes.flatMap((child): ir.BarEntry[] => {
    if (child.kind === 'when') {
      const then = barEntries(bar, child.then)
      return [{ ...child, then, else: barEntries(bar, child.else) }]
    }
    if (child.kind === 'element' && child.tag === 'Action') {
      const reader = bar.part(child)
      const item = actionItem(reader)
      reader.finish()
      return item ? [item] : []
    }
    const isBack = child.kind === 'element' && child.tag === 'BackButton'
    bar.report({
      code: CODE,
      message: isBack
        ? 'A BackButton names the button that goes back, and going from one screen to another is not supported yet: an Action with placement="start" is a button at that side'
        : 'A Toolbar accepts Action children and a title attribute',
      span: child.span,
    })
    return []
  })
}

function actionItem(element: ElementReader): ir.BarItem | undefined {
  const text = element.attribute('text')
  const position = element.constant('placement', ['start', 'end']) ?? 'start'
  const standard = element.constant('action', ACTIONS)
  const symbol = element.written('icon')
  const action = element.event('click') ?? []
  if (symbol && !isSymbol(symbol)) element.refuse(CODE, `Unknown Typewing icon: ${symbol}`)
  if (standard && symbol) element.refuse(CODE, 'An Action takes either action or icon')
  const icon: ir.Icon | undefined = standard
    ? { kind: 'standard', action: standard }
    : symbol && isSymbol(symbol)
      ? { kind: 'symbol', name: symbol }
      : undefined
  if (!icon && !text && !symbol && !element.written('action')) {
    element.refuse(CODE, 'An Action needs text, an icon or a standard action')
  }
  return {
    kind: 'item',
    label: text && ir.interpolate([text]),
    icon,
    placement: position === 'start' ? 'leading' : 'trailing',
    action,
    span: element.span,
  }
}
