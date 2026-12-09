import type * as ir from '@typewing/ir'
import { at, binding, type Site } from '../site.js'
import { local } from '../swift.js'
import type { Writer } from '../writer.js'
import { expression } from './expression.js'
import { statements } from './statement.js'

/** `onChange` hands its closure the previous value first. */
export function watcher(node: ir.Watcher, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const names = [node.previous, node.value]
  const isNamed = names.some((name) => name !== undefined)
  const parameters = names.map((name) => (name === undefined ? '_' : local(name, site)))
  const initial = node.immediate ? ', initial: true' : ''
  const closure = isNamed ? `{ ${parameters.join(', ')} in` : '{'
  out.block(`.onChange(of: ${expression(node.source, site)}${initial}) ${closure}`, () =>
    statements(node.body, out, binding(site, names)),
  )
}
