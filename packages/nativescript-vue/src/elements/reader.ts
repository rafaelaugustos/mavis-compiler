import type * as ir from '@typewing/ir'
import type { Attribute, Element, Event, Node } from '../element.js'

/** Reads one element for its definition and reports whatever the definition left unread. */
export class ElementReader {
  private readonly unread: Set<Attribute | Event>
  private readChildren = false

  constructor(
    private readonly element: Element,
    private readonly diagnostics: ir.Diagnostic[],
    private readonly resolve: (child: Node) => ir.View | undefined,
  ) {
    this.unread = new Set([...element.attributes, ...element.events])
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

  children(): ir.View[] {
    this.readChildren = true
    return this.element.children.flatMap((child) => this.resolve(child) ?? [])
  }

  finish(): void {
    const { tag, attributes, events, children } = this.element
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
