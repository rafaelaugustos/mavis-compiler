import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type ts from 'typescript'

interface Declared {
  model: ir.Model
  type: ts.Type
}

/**
 * The models declared in one place: by a component, or by the files that components import
 * their types from, which are the ones they share. TypeScript's types are structural and a
 * framework may hand one back rewritten, so a type is a model's when its properties were all
 * declared where the model was and it takes the same values.
 */
export class Models {
  private readonly declared = new Map<ts.Node, Declared>()
  private readonly found = new Map<ts.Type, ir.Model | undefined>()

  constructor(
    private readonly checker: ts.TypeChecker,
    /** The models that every component knows, when these are one component's own. */
    private readonly shared?: Models,
  ) {}

  get all(): ir.Model[] {
    return [...this.declared.values()].map(({ model }) => model)
  }

  declare(declaration: ts.Node, type: ts.Type, model: ir.Model): void {
    this.declared.set(declaration, { model, type })
    this.found.clear()
  }

  owns(name: string): boolean {
    return this.all.some((model) => model.name === name)
  }

  named(name: string): ir.Model | undefined {
    return this.all.find((model) => model.name === name) ?? this.shared?.named(name)
  }

  /** A shared model is out of reach where one of these has its name, which is all a type says. */
  of(type: ts.Type): ir.Model | undefined {
    if (!this.found.has(type)) this.found.set(type, this.find(type))
    const own = this.found.get(type)
    if (own) return own
    const shared = this.shared?.of(type)
    return shared && !this.owns(shared.name) ? shared : undefined
  }

  /** The model in a type that only whoever declared these knows, when there is one. */
  kept(type: ir.Type): string | undefined {
    const name = ir.modelOf(type)
    return name !== undefined && this.owns(name) ? name : undefined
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
