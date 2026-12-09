import type { Expression } from './expression.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'
import type { Type } from './type.js'
import type { View } from './view.js'

export const IR_VERSION = 2

export interface Module {
  version: typeof IR_VERSION
  components: Component[]
}

export interface Component {
  name: string
  state: State[]
  computed: Computed[]
  functions: FunctionDeclaration[]
  watchers: Watcher[]
  view: View
  span: Span
}

export interface State {
  name: string
  type: Type
  initial: Expression
  span: Span
}

/** A value derived from state, read like state and never assigned. */
export interface Computed {
  name: string
  type: Type
  value: Expression
  span: Span
}

export interface FunctionDeclaration {
  name: string
  body: Statement[]
  span: Span
}

/** Runs `body` after `source` changes, however many times it changed in one update. */
export interface Watcher {
  source: Expression
  /** The local that holds the source's value after the change. */
  value: string | undefined
  /** The local that holds the source's value before the change. */
  previous: string | undefined
  /** Whether `body` also runs once at the start, when `previous` is not meaningful. */
  immediate: boolean
  body: Statement[]
  span: Span
}
