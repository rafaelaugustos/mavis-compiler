import type * as ir from '@rafaelaugusto/typewing-ir'
import { readColor } from '../style/color.js'
import { gridLayout } from './grid-layout.js'
import type { ElementReader } from './reader.js'

const CODE = 'unsupported-glass'

const POINTS = /^\d*\.?\d+$/

/** Jolt's `GlassView`: a `GridLayout` with Liquid Glass for a background. */
export function glassView(element: ElementReader): ir.Stack | ir.Layers | undefined {
  const variant = element.constant('glassStyle', ['regular', 'clear']) ?? 'regular'
  const isInteractive = element.constant('glassInteractive', ['true', 'false']) === 'true'
  const radius = element.written('glassRadius') ?? 'capsule'
  element.constant('glassFallback', ['blur'])
  const tinted = element.written('glassTint')
  const tint = tinted === undefined ? undefined : readColor(tinted)
  if (element.declares('backgroundColor') || element.declares('borderRadius')) {
    element.refuse(
      CODE,
      'The glass of a GlassView is its background, with the corners that glassRadius gives it: backgroundColor and borderRadius are not supported on it',
    )
  }
  if (tinted !== undefined && !tint) {
    element.refuse(CODE, 'glassTint takes a color, as in #336699, rgb(51, 102, 153) or white')
  }
  if (radius !== 'capsule' && !POINTS.test(radius)) {
    element.refuse(CODE, 'glassRadius takes capsule or a number of points')
  }
  const glass: ir.Glass = {
    variant,
    isInteractive,
    ...(tint && { tint }),
    ...(radius !== 'capsule' && { cornerRadius: Number(radius) }),
  }
  const view = gridLayout(element)
  return view && { ...view, style: { ...view.style, glass } }
}

/** Jolt's `GlassContainer`: a `GridLayout` whose glass joins when it comes close. */
export function glassContainer(element: ElementReader): ir.Stack | ir.Layers | undefined {
  const written = element.written('glassSpacing') ?? '16'
  const spacing = POINTS.test(written) ? Number(written) : NaN
  if (!(spacing <= 200)) {
    element.refuse(CODE, 'glassSpacing takes a number of points from 0 to 200')
  }
  const view = gridLayout(element)
  return view && { ...view, style: { ...view.style, glassSpacing: spacing } }
}
