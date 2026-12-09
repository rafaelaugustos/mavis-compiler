import type { Expression } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'
import type { Type } from './type.js'
import type { View } from './view.js'

export const IR_VERSION = 1

export interface Module {
  version: typeof IR_VERSION
  components: Component[]
}

export interface Component {
  name: string
  state: State[]
  functions: FunctionDeclaration[]
  view: View
  span: Span
}

export interface State {
  name: string
  type: Type
  initial: Expression
  span: Span
}

export interface FunctionDeclaration {
  name: string
  body: Statement[]
  span: Span
}
