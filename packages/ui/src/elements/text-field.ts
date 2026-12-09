import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

export function textField(element: ElementReader): ir.TextInput | undefined {
  const text = element.model('string')
  const hint = ir.interpolate([element.attribute('placeholder') ?? ir.text('')])
  const style = element.box()
  return (
    text && {
      kind: 'input',
      ...(element.tag === 'TextArea' && { multiline: true }),
      text,
      hint,
      style,
      span: element.span,
    }
  )
}
