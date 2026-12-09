import type * as ir from '@typewing/ir'
import { at, type Site } from '../site.js'
import { local, nested, typeName } from '../swift.js'
import type { Writer } from '../writer.js'

/**
 * A class, since an object is shared by whatever holds it, and observable, so a view that read
 * one of its fields is drawn again when the field changes.
 */
export function model(node: ir.Model, out: Writer, parent: Site): void {
  const site = at(parent, node.span)
  const fields = node.fields.map((field) => ({
    name: local(field.name, site),
    type: typeName(field.type),
  }))
  out.line('@Observable')
  out.block(`final class ${nested(node.name, site)} {`, () => {
    for (const field of fields) out.line(`var ${field.name}: ${field.type}`)
    if (fields.length > 0) out.line()
    const parameters = fields.map((field) => `${field.name}: ${field.type}`)
    out.block(`init(${parameters.join(', ')}) {`, () => {
      for (const field of fields) out.line(`self.${field.name} = ${field.name}`)
    })
  })
}
