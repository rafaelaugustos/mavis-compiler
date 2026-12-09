import type * as ir from '@typewing/ir'
import { describeType } from '@typewing/typescript'
import type { Attribute, Element, Event, Model, Node } from '../element.js'

const NEEDED = { string: 'a string', boolean: 'a boolean' }

/** Reads one element for its definition and reports whatever the definition left unread. */
export class ElementReader {
  private readonly unread: Set<Attribute | Event | Model>
  private readChildren = false

  constructor(
    private readonly element: Element,
    private readonly diagnostics: ir.Diagnostic[],
    private readonly resolve: (child: Node) => ir.View | undefined,
  ) {
    this.unread = new Set([...element.attributes, ...element.events])
    if (element.model) this.unread.add(element.model)
  }

  get span(): ir.Span {
    return this.element.span
  }

  attribute(name: string): ir.Expression | undefined {
    return this.take(this.element.attributes, name)?.value
  }

  constant<const T extends string>(name: string, allowed: readonly T[]): T | undefined {
    const attribute = this.take(this.element.attributes, name)
    if (!attribute) return undefined
    const { value } = attribute
    const match = value.kind === 'literal' && allowed.find((option) => option === value.value)
    if (match) return match
    this.diagnostics.push({
      code: 'unsupported-value',
      message: `${name} must be written as ${allowed.join(' or ')}`,
      span: attribute.span,
    })
    return undefined
  }

  event(name: string): ir.Statement[] | undefined {
    return this.take(this.element.events, name)?.action
  }

  /** Where `v-model` keeps the element's value, which the element needs and is of one kind. */
  model(kind: keyof typeof NEEDED): ir.Place | undefined {
    const { tag, model, span } = this.element
    if (!model) {
      this.diagnostics.push({
        code: 'missing-model',
        message: `${tag} needs a v-model for now`,
        span,
      })
      return undefined
    }
    this.unread.delete(model)
    const { place } = model
    if (!place || place.type.kind === kind) return place
    this.diagnostics.push({
      code: 'unsupported-model',
      message: `v-model on ${tag} needs ${NEEDED[kind]}, and this is ${describeType(place.type)}`,
      span: model.span,
    })
    return undefined
  }

  children(): ir.View[] {
    this.readChildren = true
    return this.element.children.flatMap((child) => this.resolve(child) ?? [])
  }

  finish(): void {
    const { tag, attributes, events, model, children } = this.element
    if (model && this.unread.has(model)) {
      this.diagnostics.push({
        code: 'unknown-attribute',
        message: `v-model is not supported on ${tag} yet`,
        span: model.span,
      })
    }
    for (const attribute of attributes.filter((attribute) => this.unread.has(attribute))) {
      this.diagnostics.push({
        code: 'unknown-attribute',
        message: `${attribute.name} is not supported on ${tag} yet`,
        span: attribute.span,
      })
    }
    for (const event of events.filter((event) => this.unread.has(event))) {
      this.diagnostics.push({
        code: 'unknown-event',
        message: `The ${event.name} event is not supported on ${tag} yet`,
        span: event.span,
      })
    }
    const [child] = children
    if (child && !this.readChildren) {
      this.diagnostics.push({
        code: 'unexpected-children',
        message: `${tag} cannot have children`,
        span: child.span,
      })
    }
  }

  private take<T extends Attribute | Event>(from: T[], name: string): T | undefined {
    const found = from.find((candidate) => candidate.name === name)
    if (found) this.unread.delete(found)
    return found
  }
}
