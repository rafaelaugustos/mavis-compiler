import type * as ir from '@typewing/ir'
import {
  declareLocal,
  getterResult,
  lowerBody,
  lowerExpression,
  lowerType,
  refuse,
  type Context,
} from '@typewing/typescript'
import ts from 'typescript'
import type { ComponentBindings } from './bindings.js'

type Callback = Pick<ir.Watcher, 'value' | 'previous' | 'body'>

export function lowerWatcher(
  call: ts.CallExpression,
  bindings: ComponentBindings,
  context: Context,
): ir.Watcher {
  const unsupported = (node: ts.Node, message: string) =>
    refuse(context, node, 'unsupported-watch', message)

  const source = (node: ts.Expression): ir.Expression => {
    const getter = getterResult(node)
    const watched = bindings.ref(node) ?? (getter && lowerExpression(getter, context))
    if (!watched) {
      throw unsupported(node, 'watch needs a ref, a computed value or a getter as its source')
    }
    if (watched.type.kind === 'array') {
      throw unsupported(node, 'Watching an array is not supported yet')
    }
    return watched
  }

  const callback = (node: ts.Expression, isImmediate: boolean): Callback => {
    const named = bindings.function(node)
    if (named) {
      const body: ir.Statement[] = [{ kind: 'call', function: named, span: context.span(node) }]
      return { value: undefined, previous: undefined, body }
    }
    if (!ts.isArrowFunction(node) && !ts.isFunctionExpression(node)) {
      throw unsupported(node, 'A watch callback has to be a function written here or one by name')
    }
    const isAsync = node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)
    if (isAsync || node.asteriskToken || node.parameters.length > 2) {
      throw unsupported(
        node,
        'A watch callback takes the new value and the previous one, and cannot be async yet',
      )
    }
    const [, before] = node.parameters
    if (before && isImmediate) {
      throw unsupported(
        before,
        'With immediate, the first run has no previous value, which is not supported yet',
      )
    }
    const [value, previous] = node.parameters.map((parameter) => {
      const { name } = parameter
      if (!ts.isIdentifier(name) || parameter.initializer) {
        throw unsupported(parameter, 'A watch callback can only name its parameters for now')
      }
      const type = lowerType(context.checker.getTypeAtLocation(name), name, context)
      return declareLocal(context, name, type).name
    })
    return { value, previous, body: lowerBody(node.body, context) }
  }

  const immediate = (options: ts.Expression | undefined): boolean => {
    if (!options) return false
    if (!ts.isObjectLiteralExpression(options)) {
      throw unsupported(options, 'The options of watch have to be written as an object')
    }
    let immediate = false
    for (const property of options.properties) {
      const flag =
        ts.isPropertyAssignment(property) && property.name.getText() === 'immediate'
          ? property.initializer.kind
          : undefined
      if (flag !== ts.SyntaxKind.TrueKeyword && flag !== ts.SyntaxKind.FalseKeyword) {
        throw unsupported(
          property,
          'Only immediate, written as true or false, is supported among the options of watch',
        )
      }
      immediate = flag === ts.SyntaxKind.TrueKeyword
    }
    return immediate
  }

  const [watched, run, options, extra] = call.arguments
  if (!watched || !run || extra) {
    throw unsupported(call, 'watch takes a source, a callback and its options')
  }
  const isImmediate = immediate(options)
  const { value, previous, body } = callback(run, isImmediate)
  return {
    source: source(watched),
    value,
    previous,
    immediate: isImmediate,
    body,
    span: context.span(call),
  }
}
