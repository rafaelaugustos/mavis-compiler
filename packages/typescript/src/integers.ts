import * as ir from '@typewing/ir'

const INTEGER = { kind: 'integer' } as const

/**
 * JavaScript has one number type. A state or a computed value is held as an integer when every
 * value it is given is one, and as a double otherwise.
 */
export function narrowIntegers(component: ir.Component): ir.Component {
  const integers = new Set(
    [...component.state, ...component.computed]
      .filter(({ type }) => leaf(type).kind === 'double')
      .map(({ name }) => name),
  )
  for (;;) {
    const refuted = new Set<string>()
    const narrowed = new Narrowing(integers, refuted).component(component)
    if (refuted.size === 0) return narrowed
    for (const name of refuted) integers.delete(name)
  }
}

function leaf(type: ir.Type): ir.Type {
  return type.kind === 'array' ? leaf(type.element) : type
}

function withNumbers(type: ir.Type, kind: 'integer' | 'double'): ir.Type {
  if (type.kind === 'array') return arrayOf(type, kind)
  return ir.isNumeric(type) ? { kind } : type
}

function arrayOf(type: ir.ArrayType, kind: 'integer' | 'double'): ir.ArrayType {
  return { kind: 'array', element: withNumbers(type.element, kind) }
}

/** Rewrites a component for one guess of which names hold integers, noting the names it refutes. */
class Narrowing {
  constructor(
    private readonly integers: ReadonlySet<string>,
    private readonly refuted: Set<string>,
    private readonly locals: ReadonlyMap<string, boolean> = new Map(),
  ) {}

  component(node: ir.Component): ir.Component {
    return {
      ...node,
      state: node.state.map((state) => ({
        ...state,
        type: this.held(state),
        initial: this.given(state.name, state.initial),
      })),
      computed: node.computed.map((computed) => ({
        ...computed,
        type: this.held(computed),
        value: this.given(computed.name, computed.value),
      })),
      functions: node.functions.map((declaration) => ({
        ...declaration,
        body: this.statements(declaration.body),
      })),
      watchers: node.watchers.map((watcher) => {
        const whole = this.isIntegral(watcher.source)
        const inside = this.within([watcher.value, whole], [watcher.previous, whole])
        return {
          ...watcher,
          source: this.retype(watcher.source),
          body: inside.statements(watcher.body),
        }
      }),
      view: this.view(node.view),
    }
  }

  private within(...bound: [name: string | undefined, whole: boolean][]): Narrowing {
    const locals = new Map(this.locals)
    for (const [name, whole] of bound) {
      if (name !== undefined) locals.set(name, whole)
    }
    return new Narrowing(this.integers, this.refuted, locals)
  }

  private held({ name, type }: { name: string; type: ir.Type }): ir.Type {
    return this.integers.has(name) ? withNumbers(type, 'integer') : type
  }

  /** A value on its way into the state or the computed value of that name. */
  private given(name: string, value: ir.Expression): ir.Expression {
    if (!this.integers.has(name)) return this.widen(value)
    if (this.isIntegral(value)) return this.asInteger(value)
    this.refuted.add(name)
    return value
  }

  private views(nodes: ir.View[]): ir.View[] {
    return nodes.map((node) => this.view(node))
  }

  private view(node: ir.View): ir.View {
    switch (node.kind) {
      case 'stack':
        return { ...node, children: this.views(node.children) }
      case 'text':
        return { ...node, content: this.retype(node.content) }
      case 'button':
        return {
          ...node,
          label: this.retype(node.label),
          action: this.statements(node.action),
        }
      case 'when':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.views(node.then),
          else: this.views(node.else),
        }
      case 'each': {
        const inside = this.within([node.item, this.isIntegral(node.items)], [node.index, true])
        return {
          ...node,
          items: this.retype(node.items),
          key: node.key && inside.retype(node.key),
          children: inside.views(node.children),
        }
      }
    }
  }

  private statements(body: ir.Statement[]): ir.Statement[] {
    return body.map((statement) => this.statement(statement))
  }

  private statement(node: ir.Statement): ir.Statement {
    switch (node.kind) {
      case 'assign': {
        const { target } = node
        if (node.operator === '/=' && this.integers.has(target.name)) this.refuted.add(target.name)
        return {
          ...node,
          target: { ...target, type: this.held(target) },
          value: this.given(target.name, node.value),
        }
      }
      case 'append':
        return {
          ...node,
          target: { ...node.target, type: this.held(node.target) },
          value: this.given(node.target.name, node.value),
        }
      case 'call':
        return node
      case 'if':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.statements(node.then),
          else: this.statements(node.else),
        }
    }
  }

  private isIntegral(node: ir.Expression): boolean {
    switch (node.kind) {
      case 'literal':
        return typeof node.value === 'number' && Number.isSafeInteger(node.value)
      case 'state':
      case 'computed':
        return this.integers.has(node.name)
      case 'local':
        return this.locals.get(node.name) === true
      case 'arithmetic':
        return node.operator !== '/' && this.isIntegral(node.left) && this.isIntegral(node.right)
      case 'negation':
        return this.isIntegral(node.operand)
      case 'conditional':
        return this.isIntegral(node.then) && this.isIntegral(node.else)
      case 'array':
        return (
          ir.isNumeric(leaf(node.type)) &&
          node.elements.every((element) => this.isIntegral(element))
        )
      case 'length':
        return true
      case 'comparison':
      case 'logical':
      case 'not':
      case 'interpolation':
      case 'convert':
        return false
    }
  }

  /** Gives every number in an expression its type. */
  private retype(node: ir.Expression): ir.Expression {
    if (this.isIntegral(node)) return this.asInteger(node)
    switch (node.kind) {
      case 'literal':
      case 'state':
      case 'computed':
      case 'local':
      case 'length':
        return node
      case 'arithmetic':
        return { ...node, left: this.widen(node.left), right: this.widen(node.right) }
      case 'negation':
        return { ...node, operand: this.widen(node.operand) }
      case 'comparison': {
        const whole = this.isIntegral(node.left) && this.isIntegral(node.right)
        const side = (operand: ir.Expression) =>
          whole ? this.asInteger(operand) : this.widen(operand)
        return { ...node, left: side(node.left), right: side(node.right) }
      }
      case 'logical':
        return { ...node, left: this.retype(node.left), right: this.retype(node.right) }
      case 'not':
        return { ...node, operand: this.retype(node.operand) }
      case 'conditional':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.widen(node.then),
          else: this.widen(node.else),
        }
      case 'array':
        return { ...node, elements: node.elements.map((element) => this.widen(element)) }
      case 'interpolation':
        return { ...node, parts: node.parts.map((part) => this.retype(part)) }
      case 'convert':
        return { ...node, value: this.retype(node.value) }
    }
  }

  /** An integral expression, with integers all the way down. */
  private asInteger(node: ir.Expression): ir.Expression {
    switch (node.kind) {
      case 'literal':
      case 'state':
      case 'computed':
      case 'local':
        return { ...node, type: withNumbers(node.type, 'integer') }
      case 'arithmetic':
        return {
          ...node,
          left: this.asInteger(node.left),
          right: this.asInteger(node.right),
          type: INTEGER,
        }
      case 'negation':
        return { ...node, operand: this.asInteger(node.operand), type: INTEGER }
      case 'conditional':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.asInteger(node.then),
          else: this.asInteger(node.else),
          type: withNumbers(node.type, 'integer'),
        }
      case 'array':
        return {
          ...node,
          elements: node.elements.map((element) => this.asInteger(element)),
          type: arrayOf(node.type, 'integer'),
        }
      case 'length':
        return { ...node, of: this.retype(node.of) }
      case 'comparison':
      case 'logical':
      case 'not':
      case 'interpolation':
      case 'convert':
        return node
    }
  }

  /** An expression for a place that holds no integer, where an integral number becomes a double. */
  private widen(node: ir.Expression): ir.Expression {
    if (!this.isIntegral(node)) return this.retype(node)
    if (node.kind === 'literal') return { ...node, type: withNumbers(node.type, 'double') }
    if (node.kind === 'array') {
      return {
        ...node,
        elements: node.elements.map((element) => this.widen(element)),
        type: arrayOf(node.type, 'double'),
      }
    }
    return { kind: 'convert', value: this.asInteger(node), type: withNumbers(node.type, 'double') }
  }
}
