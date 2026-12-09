import * as ir from '@typewing/ir'

/** What running some statements reads and changes, through the functions that they call. */
export interface Trace {
  /** What is read, by where it is: a state, a computed value, or a field reached from one. */
  reads: Map<string, ir.Expression>
  changes: Set<string>
  /** Why what is read cannot all be known before running, when it cannot. */
  unknown: string | undefined
}

interface Located {
  path: string
  root: ir.StateReference | ir.ComputedReference
}

export function trace(body: ir.Statement[], component: ir.Component): Trace {
  const found: Trace = { reads: new Map(), changes: new Set(), unknown: undefined }
  const entered = new Set<string>()

  const read = (node: ir.Expression): void => {
    if (node.kind === 'invoke') enter(node.function)
    const located = locate(node)
    if (located) found.reads.set(located.path, node)
    else ir.operands(node).forEach(read)
  }

  const change = (place: ir.Place) => {
    const located = locate(place)
    if (located) found.changes.add(located.path)
    else found.unknown ??= 'it changes an object that it only gets as it runs'
    if (place.kind === 'member') read(place.of)
  }

  const enter = (name: string) => {
    if (entered.has(name)) return
    entered.add(name)
    const declared = component.functions.find((candidate) => candidate.name === name)
    if (!declared) return
    if (declared.parameters.some((parameter) => holdsObjects(parameter.type))) {
      found.unknown ??= `it calls ${name}, which is handed an object`
    }
    run(declared.body)
  }

  const run = (statements: ir.Statement[]) => {
    for (const node of statements) {
      switch (node.kind) {
        case 'assign':
          if (node.operator !== '=') read(node.target)
          change(node.target)
          read(node.value)
          break
        case 'append':
          read(node.target)
          change(node.target)
          read(node.value)
          break
        case 'call':
          node.arguments.forEach(read)
          enter(node.function)
          break
        case 'if':
          read(node.condition)
          run(node.then)
          run(node.else)
          break
        case 'return':
          if (node.value) read(node.value)
          break
      }
    }
  }

  run(body)
  return found
}

/**
 * Where the values that were read come from, once every computed value among them is followed
 * down to the state it is made of.
 */
export function sources(
  reads: Map<string, ir.Expression>,
  component: ir.Component,
  followed = new Set<string>(),
): Set<string> {
  const paths = new Set(reads.keys())
  for (const node of reads.values()) {
    const root = locate(node)?.root
    const computed =
      root?.kind === 'computed' && !followed.has(root.name)
        ? component.computed.find((candidate) => candidate.name === root.name)
        : undefined
    if (!computed) continue
    followed.add(computed.name)
    const value: ir.Return = { kind: 'return', value: computed.value, span: computed.span }
    const inside = trace([value], component).reads
    for (const path of sources(inside, component, followed)) paths.add(path)
  }
  return paths
}

/** Whether changing one place changes what is at the other: it is that place or holds it. */
export function reaches(changed: string, read: string): boolean {
  return read === changed || read.startsWith(`${changed}.`)
}

/** Where a value is, when it is a state, a computed value or a field reached from one of them. */
function locate(node: ir.Expression): Located | undefined {
  if (node.kind === 'state' || node.kind === 'computed') return { path: node.name, root: node }
  const holder = node.kind === 'member' ? locate(node.of) : undefined
  return holder && node.kind === 'member'
    ? { path: `${holder.path}.${node.name}`, root: holder.root }
    : undefined
}

function holdsObjects(type: ir.Type): boolean {
  return type.kind === 'array' ? holdsObjects(type.element) : type.kind === 'object'
}
