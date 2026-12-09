import type * as ir from '@typewing/ir'
import { at, binding, refuse, type Site } from '../site.js'
import { handlerName, identifier, local } from '../swift.js'
import type { Writer } from '../writer.js'
import { branches } from './branch.js'
import { expression, primary, range } from './expression.js'
import { projected } from './place.js'
import { statements } from './statement.js'
import { modifiers } from './style.js'

export function view(node: ir.View, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const views = (nodes: ir.View[], inside = site) => {
    for (const child of nodes) view(child, out, inside)
  }
  const modified = (lines: string[], isOpen: boolean) => {
    if (isOpen) out.indent(() => lines.forEach((line) => out.line(line)))
    else lines.forEach((line) => out.line(line))
  }
  switch (node.kind) {
    case 'stack': {
      const stack = node.axis === 'vertical' ? 'VStack' : 'HStack'
      const { inner, outer } = modifiers(node, site)
      const open = `${stack}(spacing: ${node.spacing}) {`
      if (node.children.length === 0) out.line(`${open}}`)
      else out.block(open, () => views(node.children, { ...site, within: node.axis }))
      modified([...inner, ...outer], false)
      break
    }
    case 'text': {
      const { inner, outer } = modifiers(node, site)
      out.line(text(node.content, site))
      modified([...inner, ...outer], true)
      break
    }
    case 'button': {
      const { inner, outer } = modifiers(node, site)
      out.line('Button {')
      out.indent(() => statements(node.action, out, site))
      out.block('} label: {', () => {
        out.line(text(node.label, site))
        modified(inner, true)
      })
      modified(outer, false)
      break
    }
    case 'input': {
      const { inner, outer } = modifiers(node, site)
      out.block(`TextField(text: ${projected(node.text, site)}) {`, () =>
        out.line(text(node.hint, site)),
      )
      modified([...inner, ...outer], false)
      break
    }
    case 'toggle': {
      const { inner, outer } = modifiers(node, site)
      out.line(`Toggle(isOn: ${projected(node.on, site)}) {}`)
      modified(['.labelsHidden()', ...inner, ...outer], true)
      break
    }
    case 'instance':
      instance(node, out, site)
      break
    case 'when':
      branches(node, out, site, (nested) => (nested.kind === 'when' ? nested : undefined), views)
      break
    case 'each':
      out.block(repetition(node, site), () =>
        views(node.children, binding(site, [node.item, node.index])),
      )
      break
  }
}

/** Whether a view ends on a line that a modifier is indented under, not on what closes it. */
export function endsOpen(node: ir.View): boolean {
  if (node.kind === 'instance') return node.handlers.length === 0
  return node.kind === 'text' || node.kind === 'toggle'
}

/**
 * The view of another component, given its props and its handlers in the order that view declares
 * them. With handlers it takes one line for each thing it is given.
 */
function instance(node: ir.Instance, out: Writer, site: Site): void {
  const shown = site.components.get(node.component)
  if (!shown) {
    refuse(site, 'unknown-component', `${node.component} is not a component of this module`)
    return
  }
  const name = identifier(shown.name)
  const props = shown.props.flatMap(({ name }) => {
    const given = node.props.find((prop) => prop.name === name)
    return given ? [`${identifier(name)}: ${expression(given.value, site)}`] : []
  })
  const handlers = shown.events.flatMap((event) => {
    const handler = node.handlers.find((candidate) => candidate.event === event.name)
    return handler ? [{ event, handler }] : []
  })
  if (handlers.length === 0) {
    out.line(`${name}(${props.join(', ')})`)
    return
  }
  out.line(`${name}(`)
  out.indent(() => {
    for (const prop of props) out.line(`${prop},`)
    handlers.forEach(({ event, handler }, position) => {
      const named = event.parameters.map((_, at) => {
        const parameter = handler.parameters[at]
        return parameter === undefined ? '_' : local(parameter, site)
      })
      out.line(`${handlerName(event.name)}: {${named.length > 0 ? ` ${named.join(', ')} in` : ''}`)
      out.indent(() => statements(handler.body, out, binding(site, handler.parameters)))
      out.line(position === handlers.length - 1 ? '}' : '},')
    })
  })
  out.line(')')
}

/** `verbatim`, because a string literal given to `Text` is a localization key and Markdown. */
function text(content: ir.Expression, site: Site): string {
  return `Text(verbatim: ${expression(content, site)})`
}

/**
 * Positions come from `enumerated`, whose pairs hold each element by value: an index into the
 * array could outlive the element it pointed at.
 */
function repetition(node: ir.Each, site: Site): string {
  const item = local(node.item, site)
  const index = node.index === undefined ? undefined : local(node.index, site)
  const key = identityOf(node, site)
  const counted = node.items.kind === 'sequence' ? range(node.items, site) : undefined
  if (!index && (key !== undefined || counted)) {
    const items = counted ?? expression(node.items, site)
    return `ForEach(${items}, id: \\.${key ?? 'self'}) { ${item} in`
  }
  const pairs = `Array(${counted ? `(${counted})` : primary(node.items, site)}.enumerated())`
  const identity = key === undefined ? 'offset' : key === 'self' ? 'element' : `element.${key}`
  return `ForEach(${pairs}, id: \\.${identity}) { ${index ?? '_'}, ${item} in`
}

/**
 * The key path from an element to what tells it from the others, or nothing when its position
 * does. The numbers of a count are their own positions.
 */
function identityOf({ key, item, index }: ir.Each, site: Site): string | undefined {
  if (!key || (key.kind === 'local' && key.name === index)) return undefined
  const path = pathFrom(item, key)
  if (path && key.type.kind !== 'object' && key.type.kind !== 'array') {
    return path.length === 0 ? 'self' : path.map(identifier).join('.')
  }
  refuse(
    site,
    'unsupported-key',
    key.type.kind === 'object'
      ? 'An object cannot be a key: use one of its fields'
      : 'Only the item, one of its fields or its position can be a key for now',
  )
  return undefined
}

function pathFrom(item: string, node: ir.Expression): string[] | undefined {
  if (node.kind === 'local') return node.name === item ? [] : undefined
  const before = node.kind === 'member' ? pathFrom(item, node.of) : undefined
  return before && node.kind === 'member' ? [...before, node.name] : undefined
}
