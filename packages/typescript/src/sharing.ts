import * as ir from '@typewing/ir'

const MESSAGE =
  'An array that is already held somewhere else would be shared by both, which is not supported yet: write a new one'

/**
 * In JavaScript two holders of one array see each other's changes, and an array of the IR is a
 * value that each holder has for itself. The two only differ once an array is changed in place,
 * so a component that does it cannot store an array that something else already holds.
 */
export function sharedArrays(component: ir.Component): ir.Diagnostic[] {
  let changesInPlace = false
  const shared = new Set<ir.Span>()
  const store = (value: ir.Expression, span: ir.Span) => {
    if (value.type.kind === 'array' && !isNew(value)) shared.add(span)
  }
  ir.visit(component, {
    statement(node) {
      if (node.kind === 'append') changesInPlace = true
      if (node.kind === 'append' || (node.kind === 'assign' && node.operator === '=')) {
        store(node.value, node.span)
      }
    },
    expression(node, span) {
      if (node.kind === 'array') node.elements.forEach((element) => store(element, span))
      if (node.kind === 'object') node.fields.forEach((field) => store(field.value, span))
    },
  })
  if (!changesInPlace) return []
  return [...shared].map((span) => ({ code: 'unsupported-sharing', message: MESSAGE, span }))
}

/** Whether an array was made where it is written, so that nothing else holds it. */
function isNew(node: ir.Expression): boolean {
  switch (node.kind) {
    case 'array':
    case 'sequence':
      return true
    case 'conditional':
      return isNew(node.then) && isNew(node.else)
    default:
      return false
  }
}
