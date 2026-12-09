/** Lines and columns start at 1. */
export interface Position {
  line: number
  column: number
}

export interface Span {
  file: string
  start: Position
  end: Position
}
