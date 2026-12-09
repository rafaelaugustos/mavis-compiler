/**
 * How a view is sized, placed and drawn. Lengths are in points.
 *
 * What holds a view has room for it. Along an axis, the view is as large as that room when it
 * fills it. Otherwise it is as large as it is told, or as what it holds needs, and stands at one
 * end of the room or in its middle.
 */
export interface Style {
  width?: Extent
  height?: Extent
  /** Where it stands along an axis that it does not fill. Absent where the room is its own size. */
  horizontal?: Placement
  vertical?: Placement
  /** Between its edges and what it holds. Its width and its height count it in. */
  padding?: Edges
  /** Around it, taken out of the room it is given. */
  margin?: Edges
  background?: Color
  /** Rounds its corners and cuts what it holds at them. */
  cornerRadius?: number
  /** From 0, which is not seen, to 1. */
  opacity?: number
  /** The color and the font of its text, and of the text inside it that is given no other. */
  color?: Color
  fontSize?: number
  fontWeight?: FontWeight
}

export type Extent = number | 'fill'

export type Placement = 'start' | 'center' | 'end'

export interface Edges {
  top: number
  trailing: number
  bottom: number
  leading: number
}

/** In sRGB. The channels go from 0 to 255 and `alpha` from 0, which is clear, to 1. */
export interface Color {
  red: number
  green: number
  blue: number
  alpha: number
}

export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900
