import type * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

const SYSTEM = 'sys://'

/**
 * NativeScript scales a picture up to the room it is in, so one with no size of its own is as wide
 * as its layout. It is asked for both until a picture can say how large it is.
 */
export function image(element: ElementReader): ir.Image | undefined {
  const src = element.written('src')
  const tint = element.tint()
  const sized = element.declares('width') && element.declares('height')
  const style = element.box()
  if (!src?.startsWith(SYSTEM) || src.length === SYSTEM.length) {
    element.refuse(
      'unsupported-image',
      `An Image shows a symbol of the system for now, as in src="${SYSTEM}star.fill"`,
    )
    return undefined
  }
  if (!sized) {
    element.refuse('unsupported-image', 'An Image needs a width and a height for now')
    return undefined
  }
  const source: ir.ImageSource = { kind: 'symbol', name: src.slice(SYSTEM.length) }
  return { kind: 'image', source, tint, style, span: element.span }
}
