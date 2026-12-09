import type * as ir from '@typewing/ir'
import type { ElementReader } from './reader.js'

export function stackLayout(element: ElementReader): ir.Stack {
  return {
    kind: 'stack',
    axis: element.constant('orientation', ['vertical', 'horizontal']) ?? 'vertical',
    spacing: 0,
    children: element.children(),
    span: element.span,
  }
}
