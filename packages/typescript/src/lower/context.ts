import type * as ir from '@typewing/ir'
import type ts from 'typescript'
import { Refusal } from '../refusal.js'

/** How the authoring framework spells component state and functions in TypeScript. */
export interface Bindings {
  state(node: ts.Node): ir.StateReference | undefined
  function(node: ts.Node): string | undefined
}

export interface Context {
  checker: ts.TypeChecker
  bindings: Bindings
  diagnostics: ir.Diagnostic[]
  span(node: ts.Node): ir.Span
}

export function refuse(context: Context, node: ts.Node, code: string, message: string): Refusal {
  return new Refusal({ code, message, span: context.span(node) })
}
