import * as ir from '@typewing/ir'

const INTEGER = { kind: 'integer' } as const

/**
 * JavaScript has one number type. Whatever holds a number, be it a state, a computed value, a
 * field, a parameter or a function's result, holds an integer when every value it is given is
 * one, and a double otherwise.
 */
export function narrowIntegers(component: ir.Component): ir.Component {
  const integers = new Set(holders(component))
  for (;;) {
    const refuted = new Set<string>()
    const narrowed = new Narrowing(component, integers, refuted).component()
    if (refuted.size === 0) return narrowed
    for (const name of refuted) integers.delete(name)
  }
}

const fieldOf = (model: string, field: string) => `${model}.${field}`
const parameterOf = (declaration: string, parameter: string) => `${declaration}(${parameter})`
const resultOf = (declaration: string) => `${declaration}()`

/** Every name that could hold integers. A component's own names share one scope. */
function holders({ models, state, computed, functions }: ir.Component): string[] {
  const numbers = <T extends { type: ir.Type }>(typed: T[]) =>
    typed.filter(({ type }) => leaf(type).kind === 'double')
  return [
    ...numbers([...state, ...computed]).map(({ name }) => name),
    ...models.flatMap((model) =>
      numbers(model.fields).map((field) => fieldOf(model.name, field.name)),
    ),
    ...functions.flatMap((declaration) => [
      ...numbers(declaration.parameters).map(({ name }) => parameterOf(declaration.name, name)),
      ...(declaration.result && leaf(declaration.result).kind === 'double'
        ? [resultOf(declaration.name)]
        : []),
    ]),
  ]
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

type Bound = [name: string | undefined, whole: boolean]

function bind(name: string | undefined, whole: boolean): Bound {
  return [name, whole]
}

/** What a place gives its values to. A field belongs to its model, whichever object it is on. */
function holder(place: ir.Place): string {
  if (place.kind === 'state') return place.name
  return fieldOf(place.of.type.kind === 'object' ? place.of.type.name : '', place.name)
}

interface Scope {
  /** Whether each local in reach holds integers. */
  locals: ReadonlyMap<string, boolean>
  /** What a `return` here gives its value to. */
  result: string | undefined
}

/** Rewrites a component for one guess of which names hold integers, noting the names it refutes. */
class Narrowing {
  constructor(
    private readonly whole: ir.Component,
    private readonly integers: ReadonlySet<string>,
    private readonly refuted: Set<string>,
    private readonly scope: Scope = { locals: new Map(), result: undefined },
  ) {}

  component(): ir.Component {
    const node = this.whole
    return {
      ...node,
      models: node.models.map((model) => ({
        ...model,
        fields: model.fields.map((field) => ({
          ...field,
          type: this.held(fieldOf(model.name, field.name), field.type),
        })),
      })),
      state: node.state.map((state) => ({
        ...state,
        type: this.held(state.name, state.type),
        initial: this.given(state.name, state.initial),
      })),
      computed: node.computed.map((computed) => ({
        ...computed,
        type: this.held(computed.name, computed.type),
        value: this.given(computed.name, computed.value),
      })),
      functions: node.functions.map((declaration) => this.declaration(declaration)),
      watchers: node.watchers.map((watcher) => this.watcher(watcher)),
      effects: node.effects.map((effect) => ({ ...effect, body: this.statements(effect.body) })),
      view: this.view(node.view),
    }
  }

  private declaration(node: ir.FunctionDeclaration): ir.FunctionDeclaration {
    const key = (parameter: ir.Parameter) => parameterOf(node.name, parameter.name)
    const inside = this.within(
      node.parameters.map((parameter) => bind(parameter.name, this.integers.has(key(parameter)))),
      resultOf(node.name),
    )
    return {
      ...node,
      parameters: node.parameters.map((parameter) => ({
        ...parameter,
        type: this.held(key(parameter), parameter.type),
      })),
      result: node.result && this.held(resultOf(node.name), node.result),
      body: inside.statements(node.body),
    }
  }

  private watcher(node: ir.Watcher): ir.Watcher {
    const inside = this.within(
      node.sources.flatMap(({ source, value, previous }) => {
        const whole = this.isIntegral(source)
        return [bind(value, whole), bind(previous, whole)]
      }),
    )
    return {
      ...node,
      sources: node.sources.map((watched) => ({
        ...watched,
        source: this.retype(watched.source),
      })),
      body: inside.statements(node.body),
    }
  }

  private within(bound: Bound[], result = this.scope.result): Narrowing {
    const locals = new Map(this.scope.locals)
    for (const [name, whole] of bound) {
      if (name !== undefined) locals.set(name, whole)
    }
    return new Narrowing(this.whole, this.integers, this.refuted, { locals, result })
  }

  private held(key: string, type: ir.Type): ir.Type {
    return this.integers.has(key) ? withNumbers(type, 'integer') : type
  }

  /** A value on its way into whatever the key names. */
  private given(key: string, value: ir.Expression): ir.Expression {
    if (!this.integers.has(key)) return this.widen(value)
    if (this.isIntegral(value)) return this.asInteger(value)
    this.refuted.add(key)
    return value
  }

  private arguments(name: string, values: ir.Expression[]): ir.Expression[] {
    const declared = this.whole.functions.find((declaration) => declaration.name === name)
    return values.map((value, position) => {
      const parameter = declared?.parameters[position]
      return parameter ? this.given(parameterOf(name, parameter.name), value) : this.retype(value)
    })
  }

  private place(node: ir.Place): ir.Place {
    if (node.kind === 'state') return { ...node, type: this.held(node.name, node.type) }
    return { ...node, of: this.retype(node.of), type: this.held(holder(node), node.type) }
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
      case 'input':
        return { ...node, text: this.place(node.text), hint: this.retype(node.hint) }
      case 'toggle':
        return { ...node, on: this.place(node.on) }
      case 'when':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.views(node.then),
          else: this.views(node.else),
        }
      case 'each': {
        const inside = this.within([
          bind(node.item, this.isIntegral(node.items)),
          bind(node.index, true),
        ])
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
        const key = holder(node.target)
        if (node.operator === '/=' && this.integers.has(key)) this.refuted.add(key)
        return { ...node, target: this.place(node.target), value: this.given(key, node.value) }
      }
      case 'append':
        return {
          ...node,
          target: this.place(node.target),
          value: this.given(holder(node.target), node.value),
        }
      case 'call':
        return { ...node, arguments: this.arguments(node.function, node.arguments) }
      case 'if':
        return {
          ...node,
          condition: this.retype(node.condition),
          then: this.statements(node.then),
          else: this.statements(node.else),
        }
      case 'return': {
        const { result } = this.scope
        if (!node.value) return node
        return { ...node, value: result ? this.given(result, node.value) : this.retype(node.value) }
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
        return this.scope.locals.get(node.name) === true
      case 'member':
        return this.integers.has(holder(node))
      case 'invoke':
        return this.integers.has(resultOf(node.function))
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
      case 'sequence':
      case 'length':
        return true
      case 'object':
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
      case 'member':
        return { ...node, of: this.retype(node.of) }
      case 'invoke':
        return { ...node, arguments: this.arguments(node.function, node.arguments) }
      case 'object':
        return {
          ...node,
          fields: node.fields.map((field) => ({
            ...field,
            value: this.given(fieldOf(node.type.name, field.name), field.value),
          })),
        }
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
      case 'sequence':
        return { ...node, count: this.retype(node.count) }
      case 'interpolation':
        return { ...node, parts: node.parts.map((part) => this.retype(part)) }
      case 'convert':
        return { ...node, value: this.retype(node.value) }
    }
  }

  /** An integral expression, with integers all the way down. */
  private asInteger(node: ir.Expression): ir.Expression {
    const type = withNumbers(node.type, 'integer')
    switch (node.kind) {
      case 'literal':
      case 'state':
      case 'computed':
      case 'local':
        return { ...node, type }
      case 'member':
        return { ...node, of: this.retype(node.of), type }
      case 'invoke':
        return { ...node, arguments: this.arguments(node.function, node.arguments), type }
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
          type,
        }
      case 'array':
        return {
          ...node,
          elements: node.elements.map((element) => this.asInteger(element)),
          type: arrayOf(node.type, 'integer'),
        }
      case 'sequence':
        return { ...node, count: this.retype(node.count), type: arrayOf(node.type, 'integer') }
      case 'length':
        return { ...node, of: this.retype(node.of) }
      case 'object':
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
