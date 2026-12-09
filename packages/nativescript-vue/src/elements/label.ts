import * as ir from '@typewing/ir'
import type { ElementReader } from './reader.js'

export function label(element: ElementReader): ir.Text {
  return {
    kind: 'text',
    content: ir.interpolate([element.attribute('text') ?? ir.text('')]),
    span: element.span,
  }
}
