import type * as ir from '@typewing/ir'
import { at, binding, refuse, type Site } from '../site.js'
import { local } from '../swift.js'
import type { Writer } from '../writer.js'
import { expression, primary } from './expression.js'
import { statements } from './statement.js'

export function watcher(node: ir.Watcher, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const initial = node.immediate ? ', initial: true' : ''
  const [only] = node.sources
  if (only && node.sources.length === 1) {
    alone(only, node.body, initial, out, site)
    return
  }
  if (node.sources.some((watched) => watched.previous !== undefined)) {
    refuse(
      site,
      'unsupported-watch',
      'The previous values of several sources are not supported yet',
    )
  }
  const named = node.sources.flatMap(({ source, value }) =>
    value === undefined ? [] : [{ source, name: value }],
  )
  const inside = binding(
    site,
    named.map(({ name }) => name),
  )
  const sources = node.sources.map(({ source }) => source)
  out.block(`.onChange(of: ${together(sources, site)}${initial}) {`, () => {
    for (const { source, name } of named) {
      out.line(`let ${local(name, site)} = ${expression(source, inside)}`)
    }
    statements(node.body, out, inside)
  })
}

/** `onChange` hands its closure the previous value first. */
function alone(
  { source, value, previous }: ir.Watched,
  body: ir.Statement[],
  initial: string,
  out: Writer,
  site: Site,
): void {
  const names = [previous, value]
  const isNamed = names.some((name) => name !== undefined)
  const parameters = names.map((name) => (name === undefined ? '_' : local(name, site)))
  const closure = isNamed ? `{ ${parameters.join(', ')} in` : '{'
  out.block(`.onChange(of: ${expression(source, site)}${initial}) ${closure}`, () =>
    statements(body, out, binding(site, names)),
  )
}

/**
 * One value that is different whenever any of several is, so that one `onChange` runs once for
 * however many of them changed. An object counts by which object it is.
 */
export function together(sources: ir.Expression[], site: Site): string {
  const [only] = sources
  if (only && sources.length === 1) return identified(only, site)
  return `[${sources.map((source) => identified(source, site)).join(', ')}] as [AnyHashable]`
}

function identified(source: ir.Expression, site: Site): string {
  const { type } = source
  if (type.kind === 'object') return `ObjectIdentifier(${expression(source, site)})`
  if (type.kind !== 'array' || !holdsObjects(type)) return expression(source, site)
  if (type.element.kind !== 'object') {
    refuse(site, 'unsupported-watch', 'Arrays of arrays of objects cannot be watched yet')
  }
  return `${primary(source, site)}.map { ObjectIdentifier($0) }`
}

function holdsObjects(type: ir.Type): boolean {
  return type.kind === 'array' ? holdsObjects(type.element) : type.kind === 'object'
}
