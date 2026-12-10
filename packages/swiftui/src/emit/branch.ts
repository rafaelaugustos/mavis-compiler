import type * as ir from '@rafaelaugusto/mavis-compiler-ir'
import { at, before, type Site } from '../site.js'
import type { Writer } from '@rafaelaugusto/mavis-compiler-ir'
import { expression } from './expression.js'

interface Branch<Node> {
  condition: ir.Expression
  then: Node[]
  else: Node[]
  span: ir.Span
}

/** Writes `if`, with an `else` that holds nothing but another branch as `else if`. */
export function branches<Node>(
  first: Branch<Node>,
  out: Writer,
  site: Site,
  asBranch: (node: Node) => Branch<Node> | undefined,
  body: (nodes: Node[]) => void,
): void {
  out.line(`if ${expression(first.condition, before(site, true))} {`)
  for (let branch = first; ;) {
    out.indent(() => body(branch.then))
    const [only] = branch.else
    const next = only && branch.else.length === 1 ? asBranch(only) : undefined
    if (!next) {
      if (branch.else.length > 0) {
        out.line('} else {')
        out.indent(() => body(branch.else))
      }
      out.line('}')
      return
    }
    out.line(`} else if ${expression(next.condition, before(at(site, next.span), true))} {`)
    branch = next
  }
}
