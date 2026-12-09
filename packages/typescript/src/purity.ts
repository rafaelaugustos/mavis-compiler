import * as ir from '@typewing/ir'

/**
 * A computed value, what a view shows and the function given to an array method are read as
 * often as a target sees fit, so nothing they call can change state. Vue asks the same of a
 * computed value and of a template.
 */
export function changingReads(component: ir.Component): ir.Diagnostic[] {
  const changing = changingFunctions(component)
  const found = new Map<string, ir.Diagnostic>()
  const check = (read: ir.Expression, span: ir.Span) =>
    ir.visitExpression(read, span, {
      expression(node) {
        if (node.kind !== 'invoke' || !changing.has(node.function)) return
        const { line, column } = span.start
        found.set(`${line}:${column} ${node.function}`, {
          code: 'unsupported-call',
          message: `${node.function} changes state, so it cannot be called where a value is only read`,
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
      if (node.kind === 'traverse') check(node.body, span)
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
    case 'when':
      return [node.condition]
    case 'each':
      return node.key ? [node.items, node.key] : [node.items]
    case 'stack':
    case 'toggle':
      return []
  }
}

/** The functions that change something other than their own variables, or call one that does. */
function changingFunctions(component: ir.Component): Set<string> {
  const changing = new Set<string>()
  const calls = new Map<string, Set<string>>()
  for (const { name, body } of component.functions) {
    const called = new Set<string>()
    ir.visitStatements(body, {
      statement(node) {
        if (node.kind === 'call') called.add(node.function)
        const changes = node.kind === 'assign' || node.kind === 'append' || node.kind === 'remove'
        if (changes && node.target.kind !== 'local') changing.add(name)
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
      if (changing.has(name) || ![...called].some((other) => changing.has(other))) continue
      changing.add(name)
      grew = true
    }
  }
  return changing
}
