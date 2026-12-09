import type * as ir from '@rafaelaugusto/typewing-ir'
import type { ElementReader } from './reader.js'
import { SCREEN } from './room.js'

const CODE = 'unsupported-page'

export function frame(element: ElementReader): ir.Navigation | undefined {
  const [first, ...others] = element.nodes()
  if (!element.isRoot) {
    element.refuse(
      CODE,
      'A Navigation is where an app goes from one screen to another: it is the root of its component and of nothing else for now',
    )
    return undefined
  }
  for (const other of others) {
    element.report({
      code: 'unexpected-children',
      message: 'A Navigation holds the Screen it starts with, and nothing else',
      span: other.span,
    })
  }
  if (first?.kind !== 'element' || first.tag !== 'Screen') {
    element.refuse(CODE, 'A Navigation holds the Screen it starts with')
    return undefined
  }
  const root = element.stead(first, SCREEN)
  return root?.kind === 'screen' ? { kind: 'navigation', root, span: element.span } : undefined
}
