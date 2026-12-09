import * as ir from '@typewing/ir'
import { lowerBody, lowerExpression, recover, Refusal, type Context } from '@typewing/typescript'
import ts from 'typescript'
import type { Attribute, Element, Event } from '../element.js'
import type { TemplateScope } from './scope.js'
import type { TemplateElement, WrittenProp } from './template-tree.js'
import type { VirtualModule } from './virtual.js'

export function lowerTemplate(
  template: TemplateElement,
  module: VirtualModule,
  scope: TemplateScope,
  context: Context,
): Element {
  const unreadable = (prop: WrittenProp) =>
    new Refusal({
      code: 'unsupported-expression',
      message: 'This expression could not be read on its own',
      span: prop.span,
    })

  const written = (prop: WrittenProp) => {
    const range = module.embedded.get(prop)
    if (!range) throw unreadable(prop)
    return range
  }

  const bound = (prop: WrittenProp): ir.Expression => {
    const node = scope.expression(written(prop))
    if (!node) throw unreadable(prop)
    return lowerExpression(node, context)
  }

  const handler = (prop: WrittenProp): ir.Statement[] => {
    const block = scope.handler(written(prop))
    if (!block) throw unreadable(prop)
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
        if (prop.kind === 'static') attributes.push({ name, value: ir.text(prop.value), span })
        else if (prop.kind === 'bound') attributes.push({ name, value: bound(prop), span })
        else events.push({ name, action: handler(prop), span })
      })
    }
    return {
      tag: node.tag,
      attributes,
      events,
      children: node.children.map(element),
      span: node.span,
    }
  }

  return element(template)
}
