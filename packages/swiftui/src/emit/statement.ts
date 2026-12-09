import type * as ir from '@typewing/ir'
import { at, type Site } from '../site.js'
import { owned } from '../swift.js'
import type { Writer } from '../writer.js'
import { branches } from './branch.js'
import { expression } from './expression.js'

export function statements(body: ir.Statement[], out: Writer, site: Site): void {
  for (const node of body) statement(node, out, at(site, node.span))
}

function statement(node: ir.Statement, out: Writer, site: Site): void {
  switch (node.kind) {
    case 'assign': {
      const value = expression(node.value, site)
      out.line(`${owned(node.target.name, site)} ${node.operator} ${value}`)
      break
    }
    case 'append':
      out.line(`${owned(node.target.name, site)}.append(${expression(node.value, site)})`)
      break
    case 'call':
      out.line(`${owned(node.function, site)}()`)
      break
    case 'if':
      branches(
        node,
        out,
        site,
        (nested) => (nested.kind === 'if' ? nested : undefined),
        (body) => statements(body, out, site),
      )
      break
  }
}
