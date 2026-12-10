import * as ir from '@rafaelaugusto/mavis-compiler-ir'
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

export function pressable(element: ElementReader): ir.Pressable | undefined {
  const label = element.string('accessibilityLabel')
  const children = element.children({ width: 'room', height: 'content' })
  if (!children.length) element.refuse('unsupported-layout', 'A Pressable needs content')
  if (label?.kind === 'literal' && !String(label.value).trim())
    element.refuse('unsupported-value', 'A Pressable needs a nonempty accessibility label')
  return (
    label && {
      kind: 'pressable',
      label,
      children,
      ...element.disabled(),
      action: element.event('click') ?? [],
      style: element.box(),
      span: element.span,
    }
  )
}
