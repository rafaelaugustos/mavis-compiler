import type * as ir from '@typewing/ir'
import { at, type Site } from '../site.js'
import type { Writer } from '../writer.js'
import { expression } from './expression.js'
import { statements } from './statement.js'

export function view(node: ir.View, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  switch (node.kind) {
    case 'stack': {
      const stack = node.axis === 'vertical' ? 'VStack' : 'HStack'
      out.block(`${stack}(spacing: ${node.spacing}) {`, () => {
        for (const child of node.children) view(child, out, site)
      })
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
  }
}

/** `verbatim`, because a string literal given to `Text` is a localization key and Markdown. */
function text(content: ir.Expression, site: Site): string {
  return `Text(verbatim: ${expression(content, site)})`
}
