import type * as ir from '@typewing/ir'
import type { ElementReader } from './reader.js'

export function switchElement(element: ElementReader): ir.Toggle | undefined {
  const on = element.model('boolean')
  return on && { kind: 'toggle', on, span: element.span }
}
