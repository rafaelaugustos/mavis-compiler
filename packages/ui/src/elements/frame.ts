import * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'
import { SCREEN } from './room.js'

const CODE = 'unsupported-page'

export function frame(element: ElementReader): ir.Navigation | undefined {
  const [first, ...others] = element.nodes()
  const model = element.navigationPath()
  if (!element.isRoot) {
    element.refuse(CODE, 'A Navigation must be the root of its component')
    return undefined
  }
  if (!model) {
    for (const other of others)
      element.report({
        code: 'unexpected-children',
        message: 'A Navigation needs a bound path to show another Screen',
        span: other.span,
      })
  }
  if (first?.kind !== 'element' || first.tag !== 'Screen') {
    element.refuse(CODE, 'A Navigation holds the Screen it starts with')
    return undefined
  }
  const root = element.stead(first, SCREEN)
  if (root?.kind !== 'screen') return undefined
  const navigation: ir.Navigation = { kind: 'navigation', root, span: element.span }
  if (!model?.place) return navigation
  const path = ir.controlRead(model.place)
  if (
    (path.kind !== 'state' && path.kind !== 'prop') ||
    path.type.kind !== 'array' ||
    (path.type.element.kind !== 'string' && !ir.isNumeric(path.type.element))
  ) {
    element.report({
      code: 'unsupported-model',
      message: 'Bind the navigation path to a list of string or numeric IDs',
      span: model.span,
    })
    return navigation
  }
  const [loop] = others
  if (
    others.length !== 1 ||
    loop?.kind !== 'each' ||
    loop.items.kind !== path.kind ||
    loop.items.name !== path.name
  ) {
    element.refuse(
      CODE,
      'After the starting Screen, repeat one destination Screen over the bound navigation path',
    )
    return navigation
  }
  if (loop.index || (loop.key && (loop.key.kind !== 'local' || loop.key.name !== loop.item))) {
    element.report({
      code: CODE,
      message: 'A destination uses the path ID as its key and takes no index',
      span: loop.span,
    })
    return navigation
  }
  const [child] = loop.children
  if (loop.children.length !== 1 || child?.kind !== 'element' || child.tag !== 'Screen') {
    element.report({
      code: CODE,
      message: 'Each navigation path entry must show one Screen',
      span: loop.span,
    })
    return navigation
  }
  const screen = element.stead(child, SCREEN)
  if (screen?.kind === 'screen')
    navigation.destination = { path: navigationBinding(model.place), item: loop.item, screen }
  return navigation
}

/** A direct setter in a controlled frontend is the same writable state as a Vue model. */
function navigationBinding(control: ir.ControlValue): ir.ControlValue {
  if (control.kind !== 'binding' || control.value.kind !== 'state' || control.body.length !== 1)
    return control
  const [write] = control.body
  if (
    write?.kind === 'assign' &&
    write.operator === '=' &&
    write.target.kind === 'state' &&
    write.target.name === control.value.name &&
    write.value.kind === 'local' &&
    write.value.name === control.parameter
  )
    return control.value
  return control
}
