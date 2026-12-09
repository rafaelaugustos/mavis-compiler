import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

export function button(element: ElementReader): ir.Button {
  return {
    kind: 'button',
    ...element.disabled(),
    label: ir.interpolate([element.attribute('text') ?? ir.text('')]),
    action: element.event('click') ?? [],
    style: element.box(),
    span: element.span,
  }
}
