import * as ir from '@rafaelaugusto/typewing-ir'
import {
  conform,
  declareLocal,
  describeType,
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
} from '@rafaelaugusto/typewing-typescript'
import ts from 'typescript'
import { requestParameters } from '@rafaelaugusto/typewing-ui'
import type {
  Attribute,
  Each,
  Element,
  Event,
  Instance,
  Model,
  Node,
} from '@rafaelaugusto/typewing-ui'
import type { TemplateScope } from './scope.js'
import type { Source } from './source.js'
import type {
  TemplateBranch,
  TemplateElement,
  TemplateLoop,
  TemplateNode,
  WrittenProp,
} from './template-tree.js'
import { camelize, componentNamed } from './virtual.js'

/** What a component has to say for another to show it. */
export type Shown = Pick<ir.Component, 'name' | 'props' | 'events'>

/** The components a script imports, by the name it gives each. None for one that was refused. */
export type Imported = ReadonlyMap<string, Shown | undefined>

export function lowerTemplate(
  { template, module, outline }: Source,
  scope: TemplateScope,
  context: Context,
  imported: Imported,
): Node | undefined {
  /** The names that the `v-for`s around what is being lowered give their items and positions. */
  const repeated: string[] = []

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

  /** `$event` is the first value of the event, under the name its component gives that value. */
  const answered = (prop: WrittenProp, event: ir.Event, shown: Pick<Shown, 'name'>): ir.Handler => {
    const listener = scope.listener(embedded(prop.written, prop.span))
    if (!listener) throw unreadable(prop.span)
    const answer = (parameters: string[], body: ir.Statement[]): ir.Handler => ({
      event: event.name,
      parameters,
      body,
    })
    if (listener.kind === 'statements') {
      const [first] = event.parameters
      const symbol = context.checker.getSymbolAtLocation(listener.event)
      if (!first || !symbol || !mentions(listener.body, symbol, context.checker)) {
        return answer([], lowerBody(listener.body, context))
      }
      const name = [first.name, 'event'].find((candidate) => !repeated.includes(candidate))
      if (name === undefined) {
        throw new Refusal({
          code: 'unsupported-handler',
          message: `$event is ${first.name} in ${shown.name}, or else event, and a v-for already uses both names here: write the handler as a function that names the value`,
          span: prop.span,
        })
      }
      context.locals.set(symbol, { kind: 'local', name, type: first.type })
      return answer([name], lowerBody(listener.body, context))
    }
    const { written } = listener
    const named = context.bindings.function(written)
    if (named) {
      const given = named.parameters.map(({ name, type }, position): ir.Expression => {
        const handed = event.parameters[position]
        if (!handed) throw unreadable(prop.span)
        return conform({ kind: 'local', name, type: handed.type }, type, written, context)
      })
      const span = context.span(written)
      return answer(
        named.parameters.map(({ name }) => name),
        [{ kind: 'call', function: named.name, arguments: given, span }],
      )
    }
    if (!ts.isArrowFunction(written) && !ts.isFunctionExpression(written)) {
      throw refuse(
        context,
        written,
        'unsupported-handler',
        'An event is answered with statements, a function written here or a function of the script, for now',
      )
    }
    if (written.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.AsyncKeyword)) {
      throw refuse(context, written, 'unsupported-handler', 'A handler cannot be async yet')
    }
    const names = written.parameters.map((parameter, position) => {
      const handed = event.parameters[position]
      const isPlain = !parameter.initializer && !parameter.dotDotDotToken
      if (!handed || !isPlain || !ts.isIdentifier(parameter.name)) {
        throw refuse(
          context,
          parameter,
          'unsupported-handler',
          `A handler names the values of ${event.name} one by one, for now`,
        )
      }
      return declareLocal(context, parameter.name, handed.type).name
    })
    return answer(names, lowerBody(written.body, context))
  }

  /** `v-model` gives a model of the component a place, which it reads and assigns. */
  const bind = (prop: WrittenProp, shown: Shown): ir.BoundArgument => {
    const name = camelize(prop.name)
    const declared = shown.props.find((candidate) => candidate.name === name)
    if (!declared?.bound) {
      throw new Refusal({
        code: declared ? 'unsupported-model' : 'unknown-prop',
        message: declared
          ? `${name} is a prop of ${shown.name} that it does not assign, so it is given as :${name}`
          : `${shown.name} has no model for ${modelDirective(name)}`,
        span: prop.span,
      })
    }
    const written = expression(prop.written, prop.span)
    const place = lowerPlace(written, context)
    conform(place, declared.type, written, context)
    return { name, place }
  }

  const instance = (node: TemplateElement, shown: Shown): Instance => {
    const props: ir.Argument[] = []
    const bound: ir.BoundArgument[] = []
    const handlers: ir.Handler[] = []
    const attributes: Attribute[] = []
    const refusal = (code: string, message: string, span: ir.Span) =>
      new Refusal({ code, message, span })
    const given = (name: string) =>
      props.some((prop) => prop.name === name) || bound.some((prop) => prop.name === name)
    for (const prop of node.props) {
      const { span } = prop
      recover(context.diagnostics, () => {
        const name = camelize(prop.name)
        if (prop.kind === 'model') {
          if (given(name)) throw refusal('duplicate-prop', `${prop.name} is given twice`, span)
          bound.push(bind(prop, shown))
          return
        }
        if (prop.kind === 'event') {
          const event = shown.events.find((event) => camelize(event.name) === name)
          const model = shown.props.find(
            (candidate) => candidate.bound && name === camelize(`update:${candidate.name}`),
          )
          if (model) {
            throw refusal(
              'unsupported-model',
              `${prop.name} is how ${shown.name} assigns its ${model.name} model, which is given with ${modelDirective(model.name)}`,
              span,
            )
          }
          if (!event) {
            throw refusal('unknown-event', `${shown.name} has no ${prop.name} event`, span)
          }
          handlers.push(answered(prop, event, shown))
          return
        }
        const declared = shown.props.find((candidate) => candidate.name === name)
        if (!declared && prop.kind === 'static') {
          attributes.push({ name: prop.name, value: ir.text(prop.value), span })
          return
        }
        if (!declared) {
          throw refusal('unknown-prop', `${prop.name} is not a prop of ${shown.name}`, span)
        }
        if (given(name)) {
          throw refusal('duplicate-prop', `${prop.name} is given twice`, span)
        }
        if (declared.bound) {
          throw refusal(
            'unsupported-model',
            `${prop.name} is a model of ${shown.name}, which is given with ${modelDirective(name)}`,
            span,
          )
        }
        if (prop.kind !== 'static') {
          const written = expression(prop.written, span)
          const value = conform(lowerExpression(written, context), declared.type, written, context)
          props.push({ name, value })
        } else if (declared.type.kind === 'string') {
          props.push({ name, value: ir.text(prop.value) })
        } else {
          throw refusal(
            'unsupported-value',
            `${prop.name} is ${describeType(declared.type)} in ${shown.name}, so it is given as :${prop.name}`,
            span,
          )
        }
      })
    }
    const written = new Set(node.props.map((prop) => camelize(prop.name)))
    const missing = shown.props
      .filter((prop) => !written.has(prop.name) && !prop.default)
      .map(({ name, bound }) => (bound ? modelDirective(name) : name))
    const [child] = node.children
    if (missing.length > 0) {
      context.diagnostics.push({
        code: 'missing-prop',
        message: `${shown.name} needs ${missing.join(', ')}`,
        span: node.span,
      })
    }
    if (child || node.caption) {
      context.diagnostics.push({
        code: 'unexpected-children',
        message: `${shown.name} cannot be given children yet`,
        span: child?.span ?? node.span,
      })
    }
    return {
      kind: 'instance',
      shown: {
        kind: 'instance',
        component: shown.name,
        props,
        ...(bound.length > 0 && { bound }),
        handlers,
        span: node.span,
      },
      attributes,
      span: node.span,
    }
  }

  /** A tag that the script imported a component under is that component, and no element. */
  const tagged = (node: TemplateElement): Node[] => {
    const name = componentNamed(node.tag, outline)
    if (name === undefined) return [element(node)]
    const shown = imported.get(name)
    return shown ? [instance(node, shown)] : []
  }

  const element = (node: TemplateElement): Element => {
    const attributes: Attribute[] = []
    const events: Event[] = []
    if (node.caption) {
      const caption = node.caption
      recover(context.diagnostics, () => {
        const parts = caption.map((part) =>
          typeof part === 'string'
            ? ir.text(part)
            : lowerExpression(expression(part, node.span), context),
        )
        attributes.push({ name: 'text', value: ir.interpolate(parts), span: node.span })
      })
    }
    let model: Model | undefined
    for (const prop of node.props) {
      const { span } = prop
      const name = camelize(prop.name)
      recover(context.diagnostics, () => {
        if (prop.kind === 'static') {
          attributes.push({ name, value: ir.text(prop.value), span })
        } else if (prop.kind === 'bound') {
          const value = lowerExpression(expression(prop.written, span), context)
          attributes.push({ name, value, span })
        } else if (prop.kind === 'model') {
          model = { place: undefined, span }
          if (prop.name !== 'modelValue') {
            throw new Refusal({
              code: 'unsupported-directive',
              message: `v-model:${prop.name} is for a component, and ${node.tag} takes v-model`,
              span,
            })
          }
          model.place = lowerPlace(expression(prop.written, span), context)
        } else {
          if (node.tag === 'Request') {
            const parameters = requestParameters(name).map((name) => ({
              name,
              type: { kind: 'string' } as const,
            }))
            const callback = answered(prop, { name, parameters, span }, { name: node.tag })
            events.push({ name, parameters: callback.parameters, action: callback.body, span })
          } else events.push({ name, action: handler(prop), span })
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
    const names = index ? [item.name, index.name] : [item.name]
    repeated.push(...names)
    const children = nodes(node.body)
    repeated.length -= names.length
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
          if (node.kind === 'element') return tagged(node)
          return node.kind === 'condition' ? when(node.branches) : [each(node)]
        }) ?? [],
    )

  return nodes([template])[0]
}

/** How a template gives a model: `v-model` for `modelValue`, and `v-model:name` for another. */
function modelDirective(name: string): string {
  return name === 'modelValue' ? 'v-model' : `v-model:${name}`
}

function mentions(node: ts.Node, symbol: ts.Symbol, checker: ts.TypeChecker): boolean {
  if (ts.isIdentifier(node) && checker.getSymbolAtLocation(node) === symbol) return true
  return ts.forEachChild(node, (child) => mentions(child, symbol, checker)) ?? false
}
