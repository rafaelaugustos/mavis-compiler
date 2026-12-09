import type * as ir from '@typewing/ir'
import type { Site } from '../site.js'

/** What is written after a view to size it, place it and draw it, one modifier to a line. */
export interface Modifiers {
  /** Up to its edges: for a button, they are the label's, so that all of it can be pressed. */
  inner: string[]
  /** Around its edges. */
  outer: string[]
}

type Placed = { [axis in ir.Axis]?: ir.Placement }

const AXES: ir.Axis[] = ['horizontal', 'vertical']

const EXTENT = { horizontal: 'width', vertical: 'height' } as const

const ACROSS: Record<ir.Axis, ir.Axis> = { horizontal: 'vertical', vertical: 'horizontal' }

const ALIGNMENTS: Record<ir.Placement, Record<ir.Placement, string | undefined>> = {
  start: { start: 'topLeading', center: 'leading', end: 'bottomLeading' },
  center: { start: 'top', center: undefined, end: 'bottom' },
  end: { start: 'topTrailing', center: 'trailing', end: 'bottomTrailing' },
}

const WEIGHTS: Record<ir.FontWeight, string> = {
  100: 'ultraLight',
  200: 'thin',
  300: 'light',
  400: 'regular',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
  800: 'heavy',
  900: 'black',
}

export function modifiers(node: ir.Boxed, site: Site): Modifiers {
  const { style } = node
  const inside = content(node)
  const filled = AXES.filter((axis) => fills(node, axis, site.within) && !fillsAlone(node, axis))
  const fixed = AXES.filter((axis) => typeof style[EXTENT[axis]] === 'number')
  const slots = AXES.filter((axis) => stands(node, axis, site.within) !== undefined)
  const inner = [
    ...fitted(node, site),
    ...text(node),
    ...padding(style.padding),
    ...frame(
      fixed.map((axis) => `${EXTENT[axis]}: ${style[EXTENT[axis]]}`),
      only(inside, fixed),
    ),
    ...frame(filled.map(infinite), only(inside, filled)),
    ...(style.background ? [`.background(${color(style.background)})`] : []),
    ...(style.cornerRadius ? [`.clipShape(.rect(cornerRadius: ${style.cornerRadius}))`] : []),
  ]
  const outer = [
    ...(style.opacity === undefined ? [] : [`.opacity(${style.opacity})`]),
    ...padding(style.margin),
    ...frame(slots.map(infinite), only(style, slots)),
  ]
  return { inner, outer }
}

/**
 * Whether a view is as large as the room it is given along an axis. In a row, what has no
 * background looks the same stretched as it does in the middle, where the row puts it anyway.
 */
function fills(node: ir.Boxed, axis: ir.Axis, within: ir.Axis | undefined): boolean {
  if (node.style[EXTENT[axis]] !== 'fill') return false
  const shows = node.kind === 'stack' || node.style.background !== undefined
  return shows || within !== 'horizontal' || axis !== 'vertical'
}

/** A text field is as wide as it is let be, with no frame. */
function fillsAlone(node: ir.Boxed, axis: ir.Axis): boolean {
  return node.kind === 'input' && axis === 'horizontal'
}

/** Where a view is told to stand, unless the stack around it puts it there: in the middle. */
function stands(
  node: ir.Boxed,
  axis: ir.Axis,
  within: ir.Axis | undefined,
): ir.Placement | undefined {
  const placement = node.style[axis]
  const isAcross = within !== undefined && ACROSS[within] === axis
  return placement === 'center' && isAcross ? undefined : placement
}

/** The views that take up room where a view is written, with the stack that holds each. */
function placed(node: ir.View, site: Site): [ir.Boxed, ir.Axis | undefined][] {
  const all = (nodes: ir.View[], inside = site) => nodes.flatMap((child) => placed(child, inside))
  switch (node.kind) {
    case 'when':
      return all([...node.then, ...node.else])
    case 'each':
      return all(node.children)
    case 'instance': {
      const shown = site.components.get(node.component)
      return shown ? all([shown.view], { ...site, within: undefined }) : []
    }
    default:
      return [[node, site.within]]
  }
}

/**
 * A stack that is only as large as what it holds, across its axis, with children that take all
 * they are offered there: they are to fill what the largest of them needs, and SwiftUI would give
 * them all there is.
 */
function fitted(node: ir.Boxed, site: Site): string[] {
  if (node.kind === 'input' && node.style.width === undefined) {
    return ['.fixedSize(horizontal: true, vertical: false)']
  }
  if (node.kind !== 'stack') return []
  const across = ACROSS[node.axis]
  if (node.style[EXTENT[across]] !== undefined) return []
  const grows = node.children
    .flatMap((child) => placed(child, { ...site, within: node.axis }))
    .some(([view, within]) => fills(view, across, within) || stands(view, across, within))
  const flags = AXES.map((axis) => `${axis}: ${grows && axis === across}`)
  return grows ? [`.fixedSize(${flags.join(', ')})`] : []
}

/** Where what a view holds stands when the view is larger than it. */
function content(node: ir.Boxed): Placed {
  switch (node.kind) {
    case 'text':
      return { horizontal: node.alignment }
    case 'toggle':
      return { horizontal: 'start' }
    case 'stack':
      return node.axis === 'vertical' ? { vertical: 'start' } : { horizontal: 'start' }
    default:
      return {}
  }
}

function only(from: Placed, axes: ir.Axis[]): Placed {
  return Object.fromEntries(axes.map((axis) => [axis, from[axis]]))
}

function infinite(axis: ir.Axis): string {
  return `max${axis === 'horizontal' ? 'Width' : 'Height'}: .infinity`
}

function frame(sizes: string[], { horizontal = 'center', vertical = 'center' }: Placed): string[] {
  if (sizes.length === 0) return []
  const aligned = ALIGNMENTS[horizontal][vertical]
  return [`.frame(${[...sizes, ...(aligned ? [`alignment: .${aligned}`] : [])].join(', ')})`]
}

function text(node: ir.Boxed): string[] {
  const { fontSize, fontWeight, color: ink } = node.style
  const weight = fontWeight && `.${WEIGHTS[fontWeight]}`
  const lines: string[] = []
  if (fontSize !== undefined) {
    lines.push(`.font(.system(size: ${fontSize}${weight ? `, weight: ${weight}` : ''}))`)
  } else if (weight) {
    lines.push(`.fontWeight(${weight})`)
  }
  if (ink) lines.push(`.foregroundStyle(${color(ink)})`)
  if (node.kind !== 'text') return lines
  if (!node.wraps) lines.push('.lineLimit(1)')
  else if (node.alignment !== 'start') {
    lines.push(`.multilineTextAlignment(.${node.alignment === 'center' ? 'center' : 'trailing'})`)
  }
  return lines
}

function padding(edges: ir.Edges | undefined): string[] {
  if (!edges) return []
  const { top, trailing, bottom, leading } = edges
  if (top === bottom && leading === trailing) {
    if (top === leading) return [`.padding(${top})`]
    return [
      ...(leading > 0 ? [`.padding(.horizontal, ${leading})`] : []),
      ...(top > 0 ? [`.padding(.vertical, ${top})`] : []),
    ]
  }
  const sides = Object.entries({ top, leading, bottom, trailing }).filter(
    ([, points]) => points > 0,
  )
  const [side] = sides
  if (side && sides.length === 1) return [`.padding(.${side[0]}, ${side[1]})`]
  return [
    `.padding(EdgeInsets(top: ${top}, leading: ${leading}, bottom: ${bottom}, trailing: ${trailing}))`,
  ]
}

function color({ red, green, blue, alpha }: ir.Color): string {
  if (alpha === 0) return '.clear'
  const channels = [red, green, blue]
  const channel = (value: number) => (value % 255 === 0 ? String(value / 255) : `${value} / 255`)
  const opaque = channels.every((value) => value === 255)
    ? '.white'
    : channels.every((value) => value === 0)
      ? '.black'
      : `Color(red: ${channel(red)}, green: ${channel(green)}, blue: ${channel(blue)})`
  return alpha === 1 ? opaque : `${opaque}.opacity(${alpha})`
}
