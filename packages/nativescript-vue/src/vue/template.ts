import * as ir from '@typewing/ir'
import {
  declareLocal,
  lowerBody,
  lowerCondition,
  lowerExpression,
  recover,
  Refusal,
  refuse,
  type Context,
  type Range,
} from '@typewing/typescript'
import ts from 'typescript'
import type { Attribute, Each, Element, Event, Node } from '../element.js'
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
      const name = ts.isIdentifier(only.expression) && context.bindings.function(only.expression)
      if (name) return [{ kind: 'call', function: name, span: context.span(only) }]
    }
    return lowerBody(block, context)
  }

  const element = (node: TemplateElement): Element => {
    const attributes: Attribute[] = []
    const events: Event[] = []
    for (const prop of node.props) {
      const { name, span } = prop
      recover(context.diagnostics, () => {
        if (prop.kind === 'static') {
          attributes.push({ name, value: ir.text(prop.value), span })
        } else if (prop.kind === 'bound') {
          const value = lowerExpression(expression(prop.written, span), context)
          attributes.push({ name, value, span })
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

  const each = (node: TemplateLoop): Each => {
    const loop = scope.loop(embedded(node.source, node.span))
    if (!loop) throw unreadable(node.span)
    const items = lowerExpression(loop.source, context)
    if (items.type.kind !== 'array') {
      throw refuse(
        context,
        loop.source,
        'unsupported-loop',
        ir.isNumeric(items.type)
          ? 'v-for over a number is not supported yet'
          : 'v-for needs an array for now',
      )
    }
    const item = declareLocal(context, loop.item, items.type.element)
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
