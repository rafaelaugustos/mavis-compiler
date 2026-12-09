import * as ir from '@rafaelaugusto/typewing-ir'

type Doing = 'changes state' | 'raises an event'

/**
 * A computed value, what a view shows and the function given to an array method are read as
 * often as a target sees fit, so nothing they call can change state or raise an event. Vue asks
 * the same of a computed value and of a template.
 */
export function changingReads(component: ir.Component): ir.Diagnostic[] {
  const changing = changingFunctions(component)
  const found = new Map<string, ir.Diagnostic>()
  const check = (read: ir.Expression, span: ir.Span) =>
    ir.visitExpression(read, span, {
      expression(node) {
        const doing = node.kind === 'invoke' ? changing.get(node.function) : undefined
        if (node.kind !== 'invoke' || !doing) return
        const { line, column } = span.start
        found.set(`${line}:${column} ${node.function}`, {
          code: 'unsupported-call',
          message: `${node.function} ${doing}, so it cannot be called where a value is only read`,
          span,
        })
      },
    })

  for (const computed of component.computed) check(computed.value, computed.span)
  for (const watcher of component.watchers) {
    for (const { source } of watcher.sources) check(source, watcher.span)
  }
  ir.visit(component, {
    view(node) {
      for (const read of shown(node)) check(read, node.span)
    },
    expression(node, span) {
      if (node.kind === 'traverse' || node.kind === 'fold') check(node.body, span)
    },
  })
  return [...found.values()]
}

function shown(node: ir.View): ir.Expression[] {
  switch (node.kind) {
    case 'text':
      return [node.content]
    case 'button':
      return [node.label]
    case 'input':
      return [node.hint]
    case 'instance':
      return node.props.map(({ value }) => value)
    case 'when':
      return [node.condition]
    case 'each':
      return node.key ? [node.items, node.key] : [node.items]
    case 'screen':
      return [
        ...(node.bar ? [node.bar.title] : []),
        ...ir.barConditions(node).map(({ condition }) => condition),
        ...ir.barItems(node).flatMap(({ label }) => label ?? []),
      ]
    case 'navigation':
    case 'stack':
    case 'layers':
    case 'scroll':
    case 'image':
    case 'toggle':
      return []
  }
}

/**
 * The functions that do more than work a value out, with what each does: change something other
 * than its own variables, raise an event, or call a function that does either.
 */
function changingFunctions(component: ir.Component): Map<string, Doing> {
  const changing = new Map<string, Doing>()
  const calls = new Map<string, Set<string>>()
  for (const { name, body } of component.functions) {
    const called = new Set<string>()
    ir.visitStatements(body, {
      statement(node) {
        if (node.kind === 'call') called.add(node.function)
        if (node.kind === 'emit') changing.set(name, changing.get(name) ?? 'raises an event')
        const changes = node.kind === 'assign' || node.kind === 'append' || node.kind === 'remove'
        if (changes && node.target.kind !== 'local') changing.set(name, 'changes state')
      },
      expression(node) {
        if (node.kind === 'invoke') called.add(node.function)
      },
    })
    calls.set(name, called)
  }
  for (let grew = true; grew;) {
    grew = false
    for (const [name, called] of calls) {
      if (changing.has(name)) continue
      const doing = [...called].flatMap((other) => changing.get(other) ?? [])[0]
      if (!doing) continue
      changing.set(name, doing)
      grew = true
    }
  }
  return changing
}
