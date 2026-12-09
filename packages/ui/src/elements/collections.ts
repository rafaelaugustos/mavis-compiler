import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'

export function nativeList(element: ElementReader): ir.NativeList | undefined {
  const nodes = element.nodes()
  const [loop] = nodes
  const style = element.box()
  if (style.height === undefined)
    element.refuse(
      'unsupported-layout',
      'A List needs a bounded height from its parent or its own height',
    )
  if (nodes.length !== 1 || loop?.kind !== 'each' || !loop.key || loop.children.length !== 1) {
    element.refuse(
      'unsupported-layout',
      'A List takes one keyed repetition with one row component or layout per item',
    )
    return
  }
  if (loop.key.type.kind !== 'string' && !ir.isNumeric(loop.key.type)) {
    element.refuse('unsupported-layout', 'A list row key must be a string or number')
    return
  }
  let identity = loop.key
  while (identity.kind === 'member') identity = identity.of
  if (identity.kind !== 'local' || identity.name !== loop.item) {
    element.refuse(
      'unsupported-key',
      'Use the item or one of its fields as the stable identity of a List row',
    )
    return
  }
  const rows = element.place(loop, { width: 'room', height: 'content' })
  return rows?.kind === 'each' ? { kind: 'list', rows, style, span: element.span } : undefined
}

export function picker(element: ElementReader): ir.Picker | undefined {
  const selection = element.model('string')
  const options = element.attribute('options')
  const label = element.attribute('label')
  const style = element.box()
  if (options?.type.kind !== 'array' || options.type.element.kind !== 'string') {
    element.refuse('unsupported-value', 'Picker options must be a list of distinct strings')
    return
  }
  if (
    options.kind === 'array' &&
    options.elements.every((item) => item.kind === 'literal') &&
    new Set(options.elements.map((item) => item.kind === 'literal' && item.value)).size !==
      options.elements.length
  ) {
    element.refuse('unsupported-value', 'Picker options must be distinct')
    return
  }
  if (!label || label.type.kind !== 'string') {
    element.refuse('unsupported-value', 'A Picker needs a text label')
    return
  }
  return selection && { kind: 'picker', selection, options, label, style, span: element.span }
}

export function datePicker(element: ElementReader): ir.DatePicker | undefined {
  const value = element.model('string')
  const label = element.string('label')
  const style = element.box()
  return value && label && { kind: 'datePicker', value, label, style, span: element.span }
}
