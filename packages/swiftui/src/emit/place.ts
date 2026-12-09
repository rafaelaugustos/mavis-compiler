import type * as ir from '@typewing/ir'
import type { Site } from '../site.js'
import { identifier } from '../swift.js'
import { expression } from './expression.js'

/**
 * The binding a control reads and writes a place through: the projection of the state that
 * holds it, or else of the object it is a field of.
 */
export function projected(place: ir.Place, site: Site): string {
  if (place.kind === 'state') return `${site.locals.has(place.name) ? 'self.' : ''}$${place.name}`
  const holder = isRooted(place.of)
    ? projected(place.of, site)
    : `Bindable(${expression(place.of, site)})`
  return `${holder}.${identifier(place.name)}`
}

/** Whether a place is reached from a state through fields alone. */
function isRooted(node: ir.Expression): node is ir.Place {
  return node.kind === 'state' || (node.kind === 'member' && isRooted(node.of))
}
