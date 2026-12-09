import type * as ir from '@typewing/ir'
import { at, binding, refuse, type Site } from '../site.js'
import { local } from '../swift.js'
import type { Writer } from '../writer.js'
import { branches } from './branch.js'
import { expression, primary } from './expression.js'
import { statements } from './statement.js'

export function view(node: ir.View, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const views = (nodes: ir.View[], inside = site) => {
    for (const child of nodes) view(child, out, inside)
  }
  switch (node.kind) {
    case 'stack': {
      const stack = node.axis === 'vertical' ? 'VStack' : 'HStack'
      out.block(`${stack}(spacing: ${node.spacing}) {`, () => views(node.children))
      break
    }
    case 'text':
      out.line(text(node.content, site))
      break
    case 'button':
      out.line('Button {')
      out.indent(() => statements(node.action, out, site))
      out.block('} label: {', () => out.line(text(node.label, site)))
      break
    case 'when':
      branches(node, out, site, (nested) => (nested.kind === 'when' ? nested : undefined), views)
      break
    case 'each':
      out.block(repetition(node, site), () =>
        views(node.children, binding(site, [node.item, node.index])),
      )
      break
  }
}

/** `verbatim`, because a string literal given to `Text` is a localization key and Markdown. */
function text(content: ir.Expression, site: Site): string {
  return `Text(verbatim: ${expression(content, site)})`
}

/**
 * Positions come from `enumerated`, whose pairs hold each element by value: an index into the
 * array could outlive the element it pointed at.
 */
function repetition(node: ir.Each, site: Site): string {
  const item = local(node.item, site)
  const index = node.index === undefined ? undefined : local(node.index, site)
  const identity = identityOf(node, site)
  if (identity === 'element' && !index) {
    return `ForEach(${expression(node.items, site)}, id: \\.self) { ${item} in`
  }
  const pairs = `Array(${primary(node.items, site)}.enumerated())`
  return `ForEach(${pairs}, id: \\.${identity}) { ${index ?? '_'}, ${item} in`
}

function identityOf({ key, item, index }: ir.Each, site: Site): 'offset' | 'element' {
  if (!key || (key.kind === 'local' && key.name === index)) return 'offset'
  if (key.kind === 'local' && key.name === item) return 'element'
  refuse(site, 'unsupported-key', 'Only the item or its position can be a key for now')
  return 'offset'
}
