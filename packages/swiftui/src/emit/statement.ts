import type * as ir from '@typewing/ir'
import { at, type Site } from '../site.js'
import { identifier } from '../swift.js'
import type { Writer } from '../writer.js'
import { expression } from './expression.js'

export function statements(body: ir.Statement[], out: Writer, site: Site): void {
  for (const node of body) out.line(statement(node, at(site, node.span)))
}

function statement(node: ir.Statement, site: Site): string {
  switch (node.kind) {
    case 'assign':
      return `${identifier(node.target.name)} ${node.operator} ${expression(node.value, site)}`
    case 'call':
      return `${identifier(node.function)}()`
  }
}
