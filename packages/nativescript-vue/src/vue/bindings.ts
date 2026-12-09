import type * as ir from '@typewing/ir'
import type { Bindings } from '@typewing/typescript'
import ts from 'typescript'

type Names = ReadonlyMap<ts.Symbol, string>

/** A ref is `name.value` in the script and `name` in the template. */
export class ComponentBindings implements Bindings {
  private readonly states = new Map<string, ir.Type>()
  private readonly functions = new Set<string>()
  private readonly declared = new Map<ts.Symbol, string>()

  constructor(
    private readonly checker: ts.TypeChecker,
    private readonly exposed: Names,
  ) {}

  declareState(name: ts.Identifier, type: ir.Type): void {
    this.states.set(name.text, type)
    this.declare(name)
  }

  declareFunction(name: ts.Identifier): void {
    this.functions.add(name.text)
    this.declare(name)
  }

  state(node: ts.Node): ir.StateReference | undefined {
    const name = ts.isIdentifier(node)
      ? this.named(this.exposed, node)
      : ts.isPropertyAccessExpression(node) && node.name.text === 'value'
        ? this.named(this.declared, node.expression)
        : undefined
    const type = name === undefined ? undefined : this.states.get(name)
    return name === undefined || !type ? undefined : { kind: 'state', name, type }
  }

  function(node: ts.Node): string | undefined {
    const name = this.named(this.declared, node) ?? this.named(this.exposed, node)
    return name !== undefined && this.functions.has(name) ? name : undefined
  }

  private declare(name: ts.Identifier): void {
    const symbol = this.checker.getSymbolAtLocation(name)
    if (symbol) this.declared.set(symbol, name.text)
  }

  private named(names: Names, node: ts.Node): string | undefined {
    const symbol = this.checker.getSymbolAtLocation(node)
    return symbol && names.get(symbol)
  }
}
