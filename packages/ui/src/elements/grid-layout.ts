import type * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { Node } from '../element.js'
import type { ElementReader } from './reader.js'
import type { Offer, Room } from './room.js'

type Track = { kind: 'auto' } | { kind: 'star'; weight: number } | { kind: 'fixed'; points: number }

const CODE = 'unsupported-grid'

const AXES = {
  horizontal: { extent: 'width', at: 'col', track: 'column' },
  vertical: { extent: 'height', at: 'row', track: 'row' },
} as const

/** One cell that every child has the whole of, as far as it stretches. */
const CELL: Room = { width: 'room', height: 'room' }

/**
 * With no rows and no columns, its children are on top of one another in its one cell. With one
 * row of columns or one column of rows it is a stack: a `*` track fills along it, an `auto` one is
 * as large as what it holds, and a number is that many points. The one row of a grid of columns
 * may be said: `*`, or `auto` where the grid is only as tall as that row anyway.
 */
export function gridLayout(element: ElementReader): ir.Stack | ir.Layers | undefined {
  const columns = tracks(element, 'columns')
  const rows = tracks(element, 'rows')
  const style = element.box()
  const nodes = element.nodes()
  const isOne = (list: Track[], extent: 'width' | 'height') => {
    const [only] = list
    if (list.length !== 1) return list.length === 0
    return only?.kind === 'star' || (only?.kind === 'auto' && style[extent] === undefined)
  }
  const isOneRow = isOne(rows, 'height')
  const isOneColumn = isOne(columns, 'width')
  if (isOneRow && isOneColumn) {
    const children = nodes.flatMap((child) => element.place(child, CELL) ?? [])
    return { kind: 'layers', style, children, span: element.span }
  }
  const axis =
    columns.length > 1 && isOneRow
      ? 'horizontal'
      : rows.length > 1 && isOneColumn
        ? 'vertical'
        : undefined
  if (!axis) {
    element.refuse(
      CODE,
      `A ${element.tag} with rows and columns is not supported yet: it is one row of columns, one column of rows, or its children on top of one another`,
    )
    return undefined
  }

  const along = axis === 'horizontal' ? columns : rows
  const { extent, at, track } = AXES[axis]
  const weights = along.flatMap((spec) => (spec.kind === 'star' ? [spec.weight] : []))
  if (new Set(weights).size > 1) {
    element.refuse(CODE, `The * ${track}s of a ${element.tag} share its ${extent} equally for now`)
  }
  if (weights.length > 0 && style[extent] === undefined) {
    element.refuse(
      CODE,
      `A * ${track} shares the ${extent} of its ${element.tag}, and this one is only as large as what it holds: let it stretch or give it a ${extent}`,
    )
  }

  const offers: Offer[] = along.map((spec) => {
    if (spec.kind === 'auto') return 'content'
    return { size: spec.kind === 'star' ? 'fill' : spec.points }
  })
  const held: (Node | undefined)[] = along.map(() => undefined)
  const misplaced = (child: Node, message: string) => {
    element.report({ code: CODE, message, span: child.span })
    return true
  }
  const isRefused = nodes.map((child) => {
    if (child.kind === 'when' || child.kind === 'each') {
      return misplaced(
        child,
        `A child of a ${element.tag} with ${track}s cannot be under v-if or v-for yet`,
      )
    }
    if (child.kind === 'slot') {
      return misplaced(child, `A ${element.tag} with ${track}s cannot hold a slot yet`)
    }
    const cell = child.attributes.find(({ name }) => name === at)
    const written = cell?.value.kind === 'literal' ? String(cell.value.value) : ''
    const position = cell ? (/^\d+$/.test(written) ? Number(written) : NaN) : 0
    if (!(position < along.length)) {
      return misplaced(child, `${at} is the number of one of the ${along.length} ${track}s, from 0`)
    }
    if (held[position]) {
      return misplaced(
        child,
        `Two children in ${track} ${position}: one on top of another is not supported yet`,
      )
    }
    held[position] = { ...child, attributes: child.attributes.filter((other) => other !== cell) }
    return false
  })
  const children = held.flatMap((child, position) => {
    if (!child) {
      if (!isRefused.includes(true)) {
        element.refuse(CODE, `Nothing is in ${track} ${position}, which is not supported yet`)
      }
      return []
    }
    const room: Room =
      axis === 'horizontal'
        ? { width: offers[position]!, height: 'room' }
        : { width: 'room', height: offers[position]! }
    return element.place(child, room) ?? []
  })
  return { kind: 'stack', axis, spacing: 0, style, children, span: element.span }
}

/** Flexible tracks, intrinsic tracks and fixed lengths, for example `1fr auto 100`. */
function tracks(element: ElementReader, name: 'columns' | 'rows'): Track[] {
  const written = element.written(name) ?? ''
  return written.split(/[\s,]+/).flatMap((spec): Track[] => {
    if (spec === '') return []
    if (spec === 'auto') return [{ kind: 'auto' }]
    const [, weight, star, rest] = /^(\d*)(fr|\*)?(.*)$/.exec(spec) ?? []
    if (rest === '' && star) return [{ kind: 'star', weight: Number(weight || '1') }]
    if (rest === '' && weight) return [{ kind: 'fixed', points: Number(weight) }]
    element.refuse(
      CODE,
      `${spec} is not a ${name.slice(0, -1)}: it is 1fr, auto or a number of points`,
    )
    return []
  })
}
