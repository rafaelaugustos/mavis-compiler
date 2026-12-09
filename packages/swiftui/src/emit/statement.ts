import type * as ir from '@typewing/ir'
import { at, type Site } from '../site.js'
import type { Writer } from '../writer.js'
import { branches } from './branch.js'
import { expression, invocation } from './expression.js'

/** Stops at a `return`: Swift would read a statement on the next line as what is returned. */
export function statements(body: ir.Statement[], out: Writer, site: Site): void {
  for (const node of body) {
    statement(node, out, at(site, node.span))
    if (node.kind === 'return') return
  }
}

function statement(node: ir.Statement, out: Writer, site: Site): void {
  switch (node.kind) {
    case 'assign': {
      const value = expression(node.value, site)
      out.line(`${expression(node.target, site)} ${node.operator} ${value}`)
      break
    }
    case 'append':
      out.line(`${expression(node.target, site)}.append(${expression(node.value, site)})`)
      break
    case 'call': {
      const call = invocation(node.function, node.arguments, site)
      out.line(site.results.has(node.function) ? `_ = ${call}` : call)
      break
    }
    case 'if':
      branches(
        node,
        out,
        site,
        (nested) => (nested.kind === 'if' ? nested : undefined),
        (body) => statements(body, out, site),
      )
      break
    case 'return':
      out.line(node.value ? `return ${expression(node.value, site)}` : 'return')
      break
  }
}
