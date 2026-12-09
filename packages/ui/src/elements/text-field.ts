import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

export function textField(element: ElementReader): ir.TextInput | undefined {
  const text = element.model('string')
  const hint = ir.interpolate([element.attribute('placeholder') ?? ir.text('')])
  const single = element.tag === 'Input'
  const secure = single && element.boolean('secure')
  const keyboard = single && element.constant('keyboard', ['text', 'email', 'number', 'decimal'])
  const submitLabel =
    single && element.constant('submitLabel', ['done', 'go', 'next', 'search', 'send'])
  const submit = single && element.event('submit')
  const error = single ? element.attribute('error') : undefined
  if (error && error.type.kind !== 'string')
    element.refuse('unsupported-value', 'A field error must be a string')
  const style = element.box()
  return (
    text && {
      kind: 'input',
      ...(element.tag === 'TextArea' && { multiline: true }),
      ...(secure && { secure }),
      ...(keyboard && { keyboard }),
      ...(submitLabel && { submitLabel }),
      ...(submit && { submit }),
      ...(error && { error }),
      text,
      hint,
      style,
      span: element.span,
    }
  )
}
