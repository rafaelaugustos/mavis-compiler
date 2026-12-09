import type * as ir from '@typewing/ir'
import { at, refuse, type Site } from '../site.js'
import { trace } from '../trace.js'
import type { Writer } from '../writer.js'
import { statements } from './statement.js'
import { together } from './watcher.js'

/**
 * SwiftUI has no effect that finds out what it reads as it runs, so the effect is an `onChange`
 * of everything its body could read. Running more often than needed changes nothing as long as
 * the body does not change what it reads, and that is refused.
 */
export function effect(node: ir.Effect, component: ir.Component, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const { reads, own, unknown } = trace(node.body, component)
  if (unknown) {
    refuse(site, 'unsupported-effect', `What this effect reads cannot be told ahead: ${unknown}`)
  } else if (own) {
    refuse(
      site,
      'unsupported-effect',
      `An effect that changes what it reads is not supported yet, and this one changes ${own}`,
    )
  } else if (reads.length === 0) {
    refuse(site, 'unsupported-effect', 'An effect that reads nothing is not supported yet')
  }
  out.block(`.onChange(of: ${together(reads, site)}, initial: true) {`, () =>
    statements(node.body, out, site),
  )
}
