import type * as ir from '@typewing/ir'
import type ts from 'typescript'

interface Declared {
  model: ir.Model
  type: ts.Type
}

/**
 * The models a component declares. TypeScript's types are structural and a framework may hand
 * one back rewritten, so a type is a model's when its properties were all declared where the
 * model was and it takes the same values.
 */
export class Models {
  private readonly declared = new Map<ts.Node, Declared>()
  private readonly found = new Map<ts.Type, ir.Model | undefined>()

  constructor(private readonly checker: ts.TypeChecker) {}

  get all(): ir.Model[] {
    return [...this.declared.values()].map(({ model }) => model)
  }

  declare(declaration: ts.Node, type: ts.Type, model: ir.Model): void {
    this.declared.set(declaration, { model, type })
    this.found.clear()
  }

  named(name: string): ir.Model | undefined {
    return this.all.find((model) => model.name === name)
  }

  of(type: ts.Type): ir.Model | undefined {
    if (!this.found.has(type)) this.found.set(type, this.find(type))
    return this.found.get(type)
  }

  private find(type: ts.Type): ir.Model | undefined {
    const properties = this.checker.getPropertiesOfType(type)
    const owners = new Set(properties.map((property) => property.declarations?.[0]?.parent))
    const [owner] = owners
    const declared = owner && owners.size === 1 ? this.declared.get(owner) : undefined
    if (!declared) return undefined
    const { checker } = this
    const same =
      type === declared.type ||
      (checker.isTypeAssignableTo(type, declared.type) &&
        checker.isTypeAssignableTo(declared.type, type))
    return same ? declared.model : undefined
  }
}
