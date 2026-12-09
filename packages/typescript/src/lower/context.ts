import type * as ir from '@typewing/ir'
import type ts from 'typescript'
import { Refusal } from '../refusal.js'

/** How the authoring framework spells what a component holds in TypeScript. */
export interface Bindings {
  read(node: ts.Node): ir.StateReference | ir.ComputedReference | undefined
  function(node: ts.Node): string | undefined
}

export interface Context {
  checker: ts.TypeChecker
  bindings: Bindings
  locals: Map<ts.Symbol, ir.LocalReference>
  diagnostics: ir.Diagnostic[]
  span(node: ts.Node): ir.Span
}

export function refuse(context: Context, node: ts.Node, code: string, message: string): Refusal {
  return new Refusal({ code, message, span: context.span(node) })
}

export function declareLocal(
  context: Context,
  name: ts.Identifier,
  type: ir.Type,
): ir.LocalReference {
  const local: ir.LocalReference = { kind: 'local', name: name.text, type }
  const symbol = context.checker.getSymbolAtLocation(name)
  if (symbol) context.locals.set(symbol, local)
  return local
}
