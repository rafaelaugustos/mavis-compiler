import type * as ir from '@rafaelaugusto/typewing-ir'
import { name, quote, type, type Context } from './kotlin.js'

export function codec(t: ir.Type, ctx: Context): string {
  switch (t.kind) {
    case 'boolean':
      return 'TwCodecs.boolean'
    case 'string':
      return 'TwCodecs.string'
    case 'integer':
      return 'TwCodecs.integer'
    case 'double':
      return 'TwCodecs.number'
    case 'array':
      return `TwCodecs.list(${codec(t.element, ctx)})`
    case 'object':
      return `${type(t, ctx)}.__twCodec`
  }
}

export function modelCodec(m: ir.Model, klass: string, ctx: Context, out: ir.Writer): void {
  out.block('companion object {', () => {
    out.line(`internal val __twCodec = TwCodec<${klass}>(`)
    out.indent(() => {
      out.line('{ value, strict -> kotlinx.serialization.json.buildJsonObject {')
      out.indent(() =>
        m.fields.forEach((f) =>
          out.line(
            `put(${quote(f.name)}, ${codec(f.type, ctx)}.encode(value.${name(f.name)}, strict))`,
          ),
        ),
      )
      out.line('} },')
      out.line('{ json, strict ->')
      out.indent(() => {
        out.line('val fields = json as kotlinx.serialization.json.JsonObject')
        out.line(`${klass}(`)
        out.indent(() => {
          for (const field of m.fields) {
            const value = `fields.getValue(${quote(field.name)})`
            out.line(`${name(field.name)} = ${codec(field.type, ctx)}.decode(${value}, strict),`)
          }
        })
        out.line(')')
      })
      out.line('},')
    })
    out.line(')')
  })
}
