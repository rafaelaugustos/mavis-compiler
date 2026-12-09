import type * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'
import type { Room } from './room.js'

const ROOMS: Record<ir.Axis, Room> = {
  vertical: { width: 'room', height: 'content' },
  horizontal: { width: 'content', height: 'room' },
}

/**
 * NativeScript makes one that is in a stack as long as what it holds, up to what is left of the
 * stack, which no scroll view of SwiftUI does: it is refused there.
 */
export function scrollView(element: ElementReader): ir.Scroll | undefined {
  const axis = element.constant('orientation', ['vertical', 'horizontal']) ?? 'vertical'
  const style = element.box()
  const extent = axis === 'vertical' ? 'height' : 'width'
  const [content, ...others] = element.nodes()
  if (style[extent] === undefined) {
    element.refuse(
      'unsupported-layout',
      `A ScrollView needs a ${extent} of its own where it is, since what it holds has none to give it: make it what a Page holds, put it in a * ${axis === 'vertical' ? 'row' : 'column'} or give it a ${extent}`,
    )
  }
  for (const other of others) {
    element.report({
      code: 'unexpected-children',
      message: 'A ScrollView holds one element: put these in a layout',
      span: other.span,
    })
  }
  const held = content && element.place(content, ROOMS[axis])
  return held && { kind: 'scroll', axis, content: held, style, span: element.span }
}
