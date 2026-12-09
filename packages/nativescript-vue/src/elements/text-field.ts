import * as ir from '@typewing/ir'
import type { ElementReader } from './reader.js'

export function textField(element: ElementReader): ir.TextInput | undefined {
  const text = element.model('string')
  const hint = ir.interpolate([element.attribute('hint') ?? ir.text('')])
  return text && { kind: 'input', text, hint, span: element.span }
}
