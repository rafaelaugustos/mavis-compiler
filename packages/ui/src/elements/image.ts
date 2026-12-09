import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

export function isSymbol(name: string): name is ir.SymbolName {
  return ir.SYMBOL_NAMES.some((symbol) => symbol === name)
}

export function image(element: ElementReader): ir.Image | undefined {
  const name = element.written('name')
  const tint = element.tint()
  const sized = element.declares('width') && element.declares('height')
  const style = element.box()
  if (!name || !isSymbol(name)) {
    element.refuse(
      'unsupported-image',
      `An Icon needs a Typewing name: ${ir.SYMBOL_NAMES.join(', ')}`,
    )
    return undefined
  }
  if (!sized) element.refuse('unsupported-image', 'An Icon needs a width and a height')
  return { kind: 'image', source: { kind: 'symbol', name }, tint, style, span: element.span }
}
