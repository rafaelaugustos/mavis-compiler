import type * as ir from '@rafaelaugusto/typewing-ir'
import type { Bindings, Emission, Held, Signature } from '@rafaelaugusto/typewing-typescript'
import ts from 'typescript'
import type { TemplateScope } from './scope.js'

type Names = ReadonlyMap<ts.Symbol, string>

/**
 * A ref or a computed value is `name.value` in the script and `name` in the template. A prop is
 * `props.name` wherever the script's name for its props is in reach, and `name` in the template.
 */
export class ComponentBindings implements Bindings {
  private readonly held = new Map<string, Held>()
  private readonly functions = new Map<string, Signature>()
  private readonly events = new Map<string, ir.Event>()
  private readonly declared = new Map<ts.Symbol, string>()
  /** What the script calls its props, and what it calls to raise an event. */
  private given: string | undefined
  private raising: string | undefined

  constructor(
    private readonly checker: ts.TypeChecker,
    private readonly scope: TemplateScope,
  ) {}

  declareState(name: ts.Identifier, type: ir.Type): void {
    this.held.set(name.text, { kind: 'state', name: name.text, type })
    this.declare(name)
  }

  declareComputed(name: ts.Identifier, type: ir.Type): void {
    this.held.set(name.text, { kind: 'computed', name: name.text, type })
    this.declare(name)
  }

  declareFunction(name: ts.Identifier, signature: Signature): void {
    this.functions.set(name.text, signature)
    this.declare(name)
  }

  declareProps(name: ts.Identifier | undefined, props: ir.Prop[]): void {
    for (const prop of props) this.held.set(prop.name, { kind: 'prop', ...prop })
    this.given = name && this.declare(name)
  }

  declareEvents(name: ts.Identifier | undefined, events: ir.Event[]): void {
    for (const event of events) this.events.set(event.name, event)
    this.raising = name && this.declare(name)
  }

  read(node: ts.Node): Held | undefined {
    if (ts.isIdentifier(node)) {
      return this.holding(this.named(this.scope.props, node) ?? this.named(this.scope.names, node))
    }
    if (!ts.isPropertyAccessExpression(node)) return undefined
    if (this.given !== undefined && this.top(node.expression) === this.given) {
      const prop = this.held.get(node.name.text)
      return prop?.kind === 'prop' ? prop : undefined
    }
    return node.name.text === 'value' ? this.ref(node.expression) : undefined
  }

  /** A ref or a computed value named as itself in the script, the way `watch` takes one. */
  ref(node: ts.Node): Held | undefined {
    const held = this.holding(this.named(this.declared, node))
    return held?.kind === 'prop' ? undefined : held
  }

  function(node: ts.Node): Signature | undefined {
    const name = this.top(node)
    return name === undefined ? undefined : this.functions.get(name)
  }

  emission(node: ts.CallExpression): Emission | undefined {
    const [name, ...values] = node.arguments
    if (this.raising === undefined || this.top(node.expression) !== this.raising) return undefined
    const event = name && ts.isStringLiteralLike(name) ? this.events.get(name.text) : undefined
    return event && { event, values }
  }

  private declare(name: ts.Identifier): string {
    const symbol = this.checker.getSymbolAtLocation(name)
    if (symbol) this.declared.set(symbol, name.text)
    return name.text
  }

  private holding(name: string | undefined): Held | undefined {
    return name === undefined ? undefined : this.held.get(name)
  }

  /** What the script declares at its top under the name a node is, in the script or the template. */
  private top(node: ts.Node): string | undefined {
    return this.named(this.declared, node) ?? this.named(this.scope.names, node)
  }

  private named(names: Names, node: ts.Node): string | undefined {
    const symbol = ts.isShorthandPropertyAssignment(node.parent)
      ? this.checker.getShorthandAssignmentValueSymbol(node.parent)
      : this.checker.getSymbolAtLocation(node)
    return symbol && names.get(symbol)
  }
}
