import * as ir from '@rafaelaugusto/typewing-ir'
import type { Element, Node } from '../element.js'
import type { ElementReader } from './reader.js'
import { SCREEN } from './room.js'

const CODE = 'unsupported-page'

/** The items a bar has for every app, by the number UIKit gives each. */
const STANDARD: Record<string, ir.StandardAction> = {
  0: 'done',
  1: 'cancel',
  2: 'edit',
  3: 'save',
  4: 'add',
  7: 'compose',
  8: 'reply',
  9: 'share',
  10: 'organize',
  11: 'bookmarks',
  12: 'search',
  13: 'refresh',
  14: 'stop',
  15: 'camera',
  16: 'trash',
  17: 'play',
  18: 'pause',
  19: 'rewind',
  20: 'fastForward',
  21: 'undo',
  22: 'redo',
  24: 'close',
}

const SYSTEM = 'sys://'

const EMPTY: ir.Bar = { title: ir.text(''), isLarge: false, items: [] }

/**
 * NativeScript shows the bar of the page a frame starts with when the bar has a title or an item,
 * unless the page says whether it is hidden.
 */
export function page(element: ElementReader): ir.Screen | undefined {
  if (!element.isRoot) {
    element.refuse(CODE, 'A Page is a screen: it is the root of its component and of nothing else')
  }
  const hidden = element.constant('actionBarHidden', ['true', 'false'])
  const background = element.background()
  const tagged = (child: Node): child is Element =>
    child.kind === 'element' && child.tag === 'ActionBar'
  const nodes = element.nodes()
  const bars = nodes.filter(tagged)
  const [content, ...others] = nodes.filter((child) => !tagged(child))
  for (const extra of [...bars.slice(1), ...others]) {
    element.report({
      code: 'unexpected-children',
      message: 'A Page holds one ActionBar and one element: put the others in a layout',
      span: extra.span,
    })
  }
  const [declared] = bars
  const bar = declared ? actionBar(element.part(declared)) : EMPTY
  const isEmpty = bar.items.length === 0 && bar.title.kind === 'literal' && bar.title.value === ''
  const isShown = hidden === undefined ? !isEmpty : hidden === 'false'
  const held = content && element.place(content, SCREEN)
  if (!content) element.refuse(CODE, 'A Page needs something to show under its bar')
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
  const isLarge = element.constant('iosLargeTitle', ['true', 'false']) === 'true'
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
    if (child.kind === 'element' && child.tag === 'ActionItem') {
      const reader = bar.part(child)
      const item = actionItem(reader)
      reader.finish()
      return item ? [item] : []
    }
    const isBack = child.kind === 'element' && child.tag === 'NavigationButton'
    bar.report({
      code: CODE,
      message: isBack
        ? 'A NavigationButton names the button that goes back, and going from one screen to another is not supported yet: an ActionItem with ios.position="left" is a button at that side'
        : 'An ActionBar holds ActionItems for now, with its title in title',
      span: child.span,
    })
    return []
  })
}

/** NativeScript puts an item at the left unless it is told to put it at the right. */
function actionItem(element: ElementReader): ir.BarItem | undefined {
  const text = element.attribute('text')
  const position = element.constant('ios.position', ['left', 'right']) ?? 'left'
  const number = element.written('ios.systemIcon')
  const picture = element.written('icon')
  const action = element.event('tap') ?? []
  const standard = number === undefined ? undefined : STANDARD[number]
  const symbol = picture?.startsWith(SYSTEM) ? picture.slice(SYSTEM.length) : ''
  if (number !== undefined && !standard) {
    element.refuse(
      CODE,
      `ios.systemIcon is the number of a bar item of UIKit, and ${number} is none`,
    )
    return undefined
  }
  if (picture !== undefined && symbol === '') {
    element.refuse(
      CODE,
      `The icon of an ActionItem is a symbol of the system for now, as in icon="${SYSTEM}plus"`,
    )
    return undefined
  }
  const icon: ir.Icon | undefined = standard
    ? { kind: 'standard', action: standard }
    : symbol
      ? { kind: 'symbol', name: symbol }
      : undefined
  if (!icon && !text) {
    element.refuse(CODE, 'An ActionItem needs a text, an icon or an ios.systemIcon')
    return undefined
  }
  return {
    kind: 'item',
    label: text && ir.interpolate([text]),
    icon,
    placement: position === 'left' ? 'leading' : 'trailing',
    action,
    span: element.span,
  }
}
