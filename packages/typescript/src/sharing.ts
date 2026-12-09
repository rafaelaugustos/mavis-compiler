import * as ir from '@rafaelaugusto/typewing-ir'

const MESSAGE =
  'An array that is already held somewhere else would be shared by both, which is not supported yet: write a new one, as in [...array]'

type Storing = ir.Let | ir.Assignment | ir.Append

/**
 * In JavaScript two holders of one array see each other's changes, and an array of the IR is a
 * value that each holder has for itself. The two only differ once an array is changed in place.
 * An array goes from one component to another as a prop or with an event, so once any of them
 * changes an array in place, none can store an array that something else already holds.
 */
export function sharedArrays(components: ir.Component[]): ir.Diagnostic[] {
  let changesInPlace = false
  for (const component of components) {
    ir.visit(component, {
      statement({ kind }) {
        changesInPlace ||= kind === 'append' || kind === 'remove'
      },
    })
  }
  return changesInPlace ? components.flatMap(stored) : []
}

/** Where a component stores an array that was not made there. */
function stored(component: ir.Component): ir.Diagnostic[] {
  const made = new Map<string, boolean>()

  /** Whether an array was made where it is written, so that nothing else holds it. */
  const isNew = (node: ir.Expression): boolean => {
    switch (node.kind) {
      case 'array':
      case 'concat':
      case 'sequence':
        return true
      case 'traverse':
        return node.method === 'filter' || node.method === 'map'
      case 'conditional':
        return isNew(node.then) && isNew(node.else)
      case 'invoke':
        return makes(node.function)
      default:
        return false
    }
  }

  /** Whether a function gives back an array that it made, or that a variable of its own did. */
  const makes = (name: string): boolean => {
    const known = made.get(name)
    if (known !== undefined) return known
    made.set(name, false)
    const body = component.functions.find((declared) => declared.name === name)?.body ?? []
    const own = owned(body, isNew)
    const returned: ir.Expression[] = []
    ir.visitStatements(body, {
      statement(node) {
        if (node.kind === 'return' && node.value) returned.push(node.value)
      },
    })
    const answer = returned.every(
      (value) => isNew(value) || (value.kind === 'local' && own.has(value.name)),
    )
    made.set(name, answer)
    return answer
  }

  const handed = new Set(ir.bodies(component).flatMap((body) => handedOn(body, isNew)))
  const shared = new Set<ir.Span>()
  const store = (value: ir.Expression, span: ir.Span) => {
    if (value.type.kind === 'array' && !isNew(value)) shared.add(span)
  }
  ir.visit(component, {
    statement(node) {
      if (stores(node) && !handed.has(node)) store(node.value, node.span)
    },
    expression(node, span) {
      if (node.kind === 'array') node.elements.forEach((element) => store(element, span))
      if (node.kind === 'object') node.fields.forEach((field) => store(field.value, span))
      if (node.kind === 'traverse' && node.method === 'map') store(node.body, span)
    },
  })
  return [...shared].map((span) => ({ code: 'unsupported-sharing', message: MESSAGE, span }))
}

function stores(node: ir.Statement): node is Storing {
  return (
    node.kind === 'let' ||
    node.kind === 'append' ||
    (node.kind === 'assign' && node.operator === '=')
  )
}

/** The variables of a body that only ever hold what they were given new. */
function owned(body: ir.Statement[], isNew: (node: ir.Expression) => boolean): Set<string> {
  const given = new Map<string, boolean>()
  const give = (name: string, value: ir.Expression) =>
    given.set(name, (given.get(name) ?? true) && isNew(value))
  ir.visitStatements(body, {
    statement(node) {
      if (node.kind === 'let') give(node.name, node.value)
      if (node.kind === 'assign' && node.target.kind === 'local') give(node.target.name, node.value)
    },
  })
  return new Set([...given].flatMap(([name, isOwn]) => (isOwn ? [name] : [])))
}

/**
 * The statements that store the array of a variable which made it and is not read again: the
 * array changes hands, and nothing is left to share it with.
 */
function handedOn(body: ir.Statement[], isNew: (node: ir.Expression) => boolean): Storing[] {
  const own = owned(body, isNew)
  const lastRead = new Map<string, ir.Statement>()
  const storing: Storing[] = []
  let current: ir.Statement | undefined
  ir.visitStatements(body, {
    statement(node) {
      current = node
      if (stores(node)) storing.push(node)
    },
    expression(node) {
      if (node.kind === 'local' && current) lastRead.set(node.name, current)
    },
  })
  return storing.filter(
    (node) =>
      node.value.kind === 'local' &&
      own.has(node.value.name) &&
      lastRead.get(node.value.name) === node,
  )
}
