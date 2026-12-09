import type * as ir from '@typewing/ir'
import type { Bindings, Signature } from '@typewing/typescript'
import ts from 'typescript'

type Names = ReadonlyMap<ts.Symbol, string>
type Held = ir.StateReference | ir.ComputedReference

/** A ref or a computed value is `name.value` in the script and `name` in the template. */
export class ComponentBindings implements Bindings {
  private readonly held = new Map<string, Held>()
  private readonly functions = new Map<string, Signature>()
  private readonly declared = new Map<ts.Symbol, string>()

  constructor(
    private readonly checker: ts.TypeChecker,
    private readonly exposed: Names,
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

  read(node: ts.Node): Held | undefined {
    if (ts.isIdentifier(node)) return this.holding(this.named(this.exposed, node))
    const unwraps = ts.isPropertyAccessExpression(node) && node.name.text === 'value'
    return unwraps ? this.ref(node.expression) : undefined
  }

  /** A ref or a computed value named as itself in the script, the way `watch` takes one. */
  ref(node: ts.Node): Held | undefined {
    return this.holding(this.named(this.declared, node))
  }

  function(node: ts.Node): Signature | undefined {
    const name = this.named(this.declared, node) ?? this.named(this.exposed, node)
    return name === undefined ? undefined : this.functions.get(name)
  }

  private declare(name: ts.Identifier): void {
    const symbol = this.checker.getSymbolAtLocation(name)
    if (symbol) this.declared.set(symbol, name.text)
  }

  private holding(name: string | undefined): Held | undefined {
    return name === undefined ? undefined : this.held.get(name)
  }

  private named(names: Names, node: ts.Node): string | undefined {
    const symbol = this.checker.getSymbolAtLocation(node)
    return symbol && names.get(symbol)
  }
}
