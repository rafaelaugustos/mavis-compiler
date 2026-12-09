import * as ir from '@typewing/ir'
import {
  declareLocal,
  lowerBody,
  lowerCondition,
  lowerExpression,
  lowerPlace,
  recover,
  Refusal,
  refuse,
  type Context,
  type Range,
  type Signature,
} from '@typewing/typescript'
import ts from 'typescript'
import type { Attribute, Each, Element, Event, Model, Node } from '../element.js'
import type { TemplateScope } from './scope.js'
import type {
  TemplateBranch,
  TemplateElement,
  TemplateLoop,
  TemplateNode,
  WrittenProp,
} from './template-tree.js'
import type { VirtualModule } from './virtual.js'

export function lowerTemplate(
  template: TemplateNode,
  module: VirtualModule,
  scope: TemplateScope,
  context: Context,
): Node | undefined {
  const unreadable = (span: ir.Span) =>
    new Refusal({
      code: 'unsupported-expression',
      message: 'This expression could not be read on its own',
      span,
    })

  const embedded = (written: Range, span: ir.Span): Range => {
    const range = module.embedded.get(written)
    if (!range) throw unreadable(span)
    return range
  }

  const expression = (written: Range, span: ir.Span): ts.Expression => {
    const node = scope.expression(embedded(written, span))
    if (!node) throw unreadable(span)
    return node
  }

  const handler = (prop: WrittenProp): ir.Statement[] => {
    const block = scope.handler(embedded(prop.written, prop.span))
    if (!block) throw unreadable(prop.span)
    const [only] = block.statements
    if (only && block.statements.length === 1 && ts.isExpressionStatement(only)) {
      const written = only.expression
      const named = ts.isIdentifier(written) && context.bindings.function(written)
      if (named) return [byName(named, only)]
      if (ts.isArrowFunction(written) || ts.isFunctionExpression(written)) return inline(written)
    }
    return lowerBody(block, context)
  }

  /** A handler written as a function is called with the event, which it cannot take yet. */
  const inline = (written: ts.ArrowFunction | ts.FunctionExpression): ir.Statement[] => {
    const [event] = written.parameters
    const isAsync = written.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.AsyncKeyword)
    if (event || isAsync) {
      throw refuse(
        context,
        event ?? written,
        'unsupported-handler',
        'A handler written as a function cannot take the event or be async yet',
      )
    }
    return lowerBody(written.body, context)
  }

  /** A handler given by name is called with the event, which no parameter can take yet. */
  const byName = (called: Signature, node: ts.Node): ir.Statement => {
    if (called.parameters.length > 0) {
      throw refuse(
        context,
        node,
        'unsupported-handler',
        `${called.name} takes parameters: call it with them, as in ${called.name}(…)`,
      )
    }
    return { kind: 'call', function: called.name, arguments: [], span: context.span(node) }
  }

  const element = (node: TemplateElement): Element => {
    const attributes: Attribute[] = []
    const events: Event[] = []
    let model: Model | undefined
    for (const prop of node.props) {
      const { name, span } = prop
      recover(context.diagnostics, () => {
        if (prop.kind === 'static') {
          attributes.push({ name, value: ir.text(prop.value), span })
        } else if (prop.kind === 'bound') {
          const value = lowerExpression(expression(prop.written, span), context)
          attributes.push({ name, value, span })
        } else if (prop.kind === 'model') {
          model = { place: undefined, span }
          model.place = lowerPlace(expression(prop.written, span), context)
        } else {
          events.push({ name, action: handler(prop), span })
        }
      })
    }
    return {
      kind: 'element',
      tag: node.tag,
      attributes,
      events,
      model,
      children: nodes(node.children),
      span: node.span,
    }
  }

  const when = ([branch, ...rest]: TemplateBranch[]): Node[] => {
    if (!branch) return []
    const then = nodes(branch.body)
    if (!branch.condition) return then
    const otherwise = recover(context.diagnostics, () => when(rest)) ?? []
    const condition = lowerCondition(expression(branch.condition, branch.span), context)
    return [{ kind: 'when', condition, then, else: otherwise, span: branch.span }]
  }

  /** `v-for="n in count"` goes over the whole numbers from 1 to the count. */
  const over = (source: ir.Expression, node: ts.Node): [ir.Expression, ir.Type] => {
    const { type } = source
    if (type.kind === 'array') return [source, type.element]
    if (!ir.isNumeric(type)) {
      throw refuse(context, node, 'unsupported-loop', 'v-for needs an array or a number for now')
    }
    return [{ kind: 'sequence', count: source, type: { kind: 'array', element: type } }, type]
  }

  const each = (node: TemplateLoop): Each => {
    const loop = scope.loop(embedded(node.source, node.span))
    if (!loop) throw unreadable(node.span)
    const [items, element] = over(lowerExpression(loop.source, context), loop.source)
    const item = declareLocal(context, loop.item, element)
    const index = loop.index && declareLocal(context, loop.index, { kind: 'integer' })
    const children = nodes(node.body)
    return {
      kind: 'each',
      items,
      item: item.name,
      index: index?.name,
      key: node.key && lowerExpression(expression(node.key, node.span), context),
      children,
      span: node.span,
    }
  }

  const nodes = (templates: TemplateNode[]): Node[] =>
    templates.flatMap(
      (node) =>
        recover(context.diagnostics, () => {
          if (node.kind === 'element') return [element(node)]
          return node.kind === 'condition' ? when(node.branches) : [each(node)]
        }) ?? [],
    )

  return nodes([template])[0]
}
