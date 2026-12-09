import type { Expression } from './expression.js'
import type { Component } from './module.js'
import type { Span } from './span.js'
import type { Statement } from './statement.js'
import type { View } from './view.js'

/** The expressions written directly inside an expression. */
export function operands(node: Expression): Expression[] {
  switch (node.kind) {
    case 'literal':
    case 'state':
    case 'computed':
    case 'local':
      return []
    case 'arithmetic':
    case 'comparison':
    case 'logical':
      return [node.left, node.right]
    case 'negation':
    case 'not':
      return [node.operand]
    case 'conditional':
      return [node.condition, node.then, node.else]
    case 'array':
      return node.elements
    case 'sequence':
      return [node.count]
    case 'object':
      return node.fields.map((field) => field.value)
    case 'member':
    case 'length':
      return [node.of]
    case 'invoke':
      return node.arguments
    case 'interpolation':
      return node.parts
    case 'convert':
      return [node.value]
  }
}

export interface Visitor {
  statement?(node: Statement): void
  /** Called for every expression, however deep, with the span of what it is written in. */
  expression?(node: Expression, span: Span): void
}

export function visit(component: Component, visitor: Visitor): void {
  const expression = (node: Expression, span: Span): void => {
    visitor.expression?.(node, span)
    for (const operand of operands(node)) expression(operand, span)
  }

  const statements = (body: Statement[]): void => {
    for (const node of body) {
      visitor.statement?.(node)
      const read = (value: Expression) => expression(value, node.span)
      switch (node.kind) {
        case 'assign':
        case 'append':
          read(node.target)
          read(node.value)
          break
        case 'call':
          node.arguments.forEach(read)
          break
        case 'if':
          read(node.condition)
          statements(node.then)
          statements(node.else)
          break
        case 'return':
          if (node.value) read(node.value)
          break
      }
    }
  }

  const views = (nodes: View[]): void => {
    for (const node of nodes) {
      const read = (value: Expression) => expression(value, node.span)
      switch (node.kind) {
        case 'stack':
          views(node.children)
          break
        case 'text':
          read(node.content)
          break
        case 'button':
          read(node.label)
          statements(node.action)
          break
        case 'input':
          read(node.text)
          read(node.hint)
          break
        case 'toggle':
          read(node.on)
          break
        case 'when':
          read(node.condition)
          views(node.then)
          views(node.else)
          break
        case 'each':
          read(node.items)
          if (node.key) read(node.key)
          views(node.children)
          break
      }
    }
  }

  for (const state of component.state) expression(state.initial, state.span)
  for (const computed of component.computed) expression(computed.value, computed.span)
  for (const declaration of component.functions) statements(declaration.body)
  for (const watcher of component.watchers) {
    for (const { source } of watcher.sources) expression(source, watcher.span)
    statements(watcher.body)
  }
  for (const effect of component.effects) statements(effect.body)
  views([component.view])
}
