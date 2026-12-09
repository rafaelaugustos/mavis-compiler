import * as ir from '@typewing/ir'
import { describe, expect, it } from 'vitest'
import {
  append,
  arithmetic,
  arrayOf,
  assign,
  button,
  choose,
  compare,
  component,
  computed,
  declare,
  derive,
  double,
  each,
  integer,
  lengthOf,
  list,
  literal,
  local,
  logical,
  negate,
  not,
  span,
  stack,
  state,
  text,
  toDouble,
  watch,
  when,
} from '../../../test/support/ir.js'
import { expression } from '../src/emit/expression.js'
import { swiftui } from '../src/index.js'

function emit(node: ir.Expression): string {
  const diagnostics: ir.Diagnostic[] = []
  const swift = expression(node, { span, diagnostics, locals: new Set() })
  expect(diagnostics).toEqual([])
  return swift
}

function refusals(node: ir.Component): string[] {
  const { files, diagnostics } = swiftui.emit({ version: ir.IR_VERSION, components: [node] })
  expect(files).toEqual([])
  return diagnostics.map(({ code }) => code)
}

function body(parts: Partial<ir.Component>): string[] {
  const { files, diagnostics } = swiftui.emit({
    version: ir.IR_VERSION,
    components: [component(parts)],
  })
  expect(diagnostics).toEqual([])
  const lines = files[0]!.contents.split('\n')
  const start = lines.indexOf('    var body: some View {')
  const end = lines.indexOf('    }', start)
  return lines.slice(start + 1, end).map((line) => line.slice(8))
}

const [a, b, c] = ['a', 'b', 'c'].map((name) => state(name, 'integer')) as [
  ir.StateReference,
  ir.StateReference,
  ir.StateReference,
]
const [ready, busy] = [state('ready', 'boolean'), state('busy', 'boolean')]
const names = state('names', arrayOf('string'))

describe('expressions', () => {
  it('parenthesizes only where precedence needs it', () => {
    expect(emit(arithmetic(arithmetic(a, '+', b), '*', c))).toBe('(a + b) * c')
    expect(emit(arithmetic(a, '+', arithmetic(b, '*', c)))).toBe('a + b * c')
    expect(emit(arithmetic(a, '-', arithmetic(b, '-', c)))).toBe('a - (b - c)')
    expect(emit(arithmetic(arithmetic(a, '-', b), '-', c))).toBe('a - b - c')
  })

  it('orders arithmetic, comparisons and logic as Swift does', () => {
    const sum = arithmetic(a, '+', b)
    expect(emit(compare(sum, '>', c))).toBe('a + b > c')
    expect(emit(logical(compare(a, '<', b), '&&', logical(ready, '||', busy)))).toBe(
      'a < b && (ready || busy)',
    )
    expect(emit(logical(logical(ready, '&&', busy), '||', compare(a, '==', b)))).toBe(
      'ready && busy || a == b',
    )
  })

  it('never chains comparisons', () => {
    expect(emit(compare(compare(a, '<', b), '==', compare(b, '<', c)))).toBe('(a < b) == (b < c)')
  })

  it('applies a prefix operator to all of its operand', () => {
    expect(emit(not(ready))).toBe('!ready')
    expect(emit(not(not(ready)))).toBe('!(!ready)')
    expect(emit(not(compare(a, '==', b)))).toBe('!(a == b)')
    expect(emit(negate(arithmetic(a, '+', b)))).toBe('-(a + b)')
    expect(emit(negate(integer(-1)))).toBe('-(-1)')
    expect(emit(arithmetic(a, '-', integer(-1)))).toBe('a - -1')
  })

  it('keeps a choice inside another one apart', () => {
    const inner = choose(busy, integer(1), integer(2))
    expect(emit(choose(ready, a, inner))).toBe('ready ? a : (busy ? 1 : 2)')
    expect(emit(arithmetic(choose(ready, a, b), '+', c))).toBe('(ready ? a : b) + c')
  })

  it('writes a double so that Swift reads a double', () => {
    expect(emit(double(2))).toBe('2.0')
    expect(emit(double(0.5))).toBe('0.5')
    expect(emit(double(1e21))).toBe('1e+21')
    expect(emit(integer(2))).toBe('2')
  })

  it('converts between number types', () => {
    expect(emit(arithmetic(state('total'), '*', toDouble(a)))).toBe('total * Double(a)')
    expect(emit(toDouble(state('sizes', arrayOf('integer')), arrayOf('double')))).toBe(
      'sizes.map { Double($0) }',
    )
  })

  it('counts an array by its elements and a string by its UTF-16 code units', () => {
    expect(emit(lengthOf(names))).toBe('names.count')
    expect(emit(lengthOf(state('title', 'string')))).toBe('title.utf16.count')
    expect(emit(lengthOf(choose(ready, names, list([], 'string'))))).toBe(
      '(ready ? names : []).count',
    )
  })

  it('writes an array with its elements', () => {
    expect(emit(list([ir.text('a'), ir.text('b')], 'string'))).toBe('["a", "b"]')
  })

  it('escapes what a Swift string cannot hold as written', () => {
    expect(emit(ir.text('say "hi"\n\\(name)\u0007'))).toBe('"say \\"hi\\"\\n\\\\(name)\\u{7}"')
  })

  it('interpolates everything that is not text', () => {
    const parts = [ir.text('"'), a, ir.text(' is '), literal(true, 'boolean')]
    expect(emit(ir.interpolate(parts))).toBe('"\\"\\(a) is \\(true)"')
    const light = choose(ready, ir.text('on'), ir.text('off'))
    expect(emit(ir.interpolate([ir.text('It is '), light]))).toBe(
      '"It is \\(ready ? "on" : "off")"',
    )
  })

  it('quotes a name that is a Swift keyword', () => {
    expect(emit(state('repeat', 'integer'))).toBe('`repeat`')
  })
})

describe('refusals', () => {
  it('does not turn a double or an array into text yet', () => {
    const price = declare('price', double(9.5))
    const view = text(ir.interpolate([ir.text('Price: '), state('price')]))
    expect(refusals(component({ state: [price], view }))).toEqual(['unsupported-number-text'])
    expect(refusals(component({ view: text(ir.interpolate([names])) }))).toEqual([
      'unsupported-array-text',
    ])
  })

  it('keeps the names SwiftUI needs for itself', () => {
    expect(refusals(component({ state: [declare('body', integer(0))] }))).toEqual(['reserved-name'])
    expect(refusals(component({ state: [declare('$count', integer(0))] }))).toEqual([
      'unsupported-name',
    ])
    expect(refusals(component({ view: each({ items: names, item: '$name' }) }))).toEqual([
      'unsupported-name',
    ])
  })

  it('tells items apart by themselves or by their position only', () => {
    const key = ir.interpolate([local('name', 'string'), ir.text('!')])
    expect(refusals(component({ view: each({ items: names, item: 'name', key }) }))).toEqual([
      'unsupported-key',
    ])
  })
})

describe('views', () => {
  it('writes an else that only holds another condition as else if', () => {
    const view = when(
      ready,
      [text(ir.text('Ready'))],
      [when(busy, [text(ir.text('Busy'))], [text(ir.text('Idle')), text(ir.text('Still'))])],
    )
    expect(body({ view })).toEqual([
      'if ready {',
      '    Text(verbatim: "Ready")',
      '} else if busy {',
      '    Text(verbatim: "Busy")',
      '} else {',
      '    Text(verbatim: "Idle")',
      '    Text(verbatim: "Still")',
      '}',
    ])
  })

  it('leaves out an empty else', () => {
    expect(body({ view: when(ready, [text(ir.text('Ready'))]) })).toEqual([
      'if ready {',
      '    Text(verbatim: "Ready")',
      '}',
    ])
  })

  it('repeats by position unless the item is its own key', () => {
    const name = local('name', 'string')
    const children = [text(name)]
    const repeated = (parts: Partial<ir.Each>) =>
      body({ view: each({ items: names, item: 'name', children, ...parts }) })[0]

    expect(repeated({})).toBe('ForEach(Array(names.enumerated()), id: \\.offset) { _, name in')
    expect(repeated({ index: 'at', key: local('at', 'integer') })).toBe(
      'ForEach(Array(names.enumerated()), id: \\.offset) { at, name in',
    )
    expect(repeated({ key: name })).toBe('ForEach(names, id: \\.self) { name in')
    expect(repeated({ index: 'at', key: name })).toBe(
      'ForEach(Array(names.enumerated()), id: \\.element) { at, name in',
    )
  })

  it('reaches a member that a local hides through self', () => {
    const count = state('count', 'integer')
    const view = each({
      items: state('counts', arrayOf('integer')),
      item: 'count',
      children: [
        button('Keep', assign(count, '=', local('count', 'integer')), {
          kind: 'call',
          function: 'reset',
          span,
        }),
      ],
    })
    expect(body({ view }).slice(1, 4)).toEqual([
      '    Button {',
      '        self.count = count',
      '        reset()',
    ])
  })
})

describe('watchers', () => {
  const count = state('count', 'integer')

  it('names the previous value first, as onChange does', () => {
    const named = (parts: Partial<ir.Watcher>) =>
      body({ watchers: [watch({ source: count, ...parts })] }).at(-2)

    expect(named({})).toBe('.onChange(of: count) {')
    expect(named({ value: 'next' })).toBe('.onChange(of: count) { _, next in')
    expect(named({ value: 'next', previous: 'last', immediate: true })).toBe(
      '.onChange(of: count, initial: true) { last, next in',
    )
  })

  it('groups a root that is not one view', () => {
    const view = when(ready, [text(ir.text('Ready'))])
    expect(body({ view, watchers: [watch({ source: count })] })).toEqual([
      'Group {',
      '    if ready {',
      '        Text(verbatim: "Ready")',
      '    }',
      '}',
      '.onChange(of: count) {',
      '}',
    ])
  })

  it('indents a modifier under a view that does not end in a brace', () => {
    const watched = watch({ source: count, body: [append(names, ir.text('changed'))] })
    expect(body({ view: text(ir.text('Hello')), watchers: [watched] })).toEqual([
      'Text(verbatim: "Hello")',
      '    .onChange(of: count) {',
      '        names.append("changed")',
      '    }',
    ])
  })
})

describe('components', () => {
  it('emits state, computed values, the view and functions in that order', () => {
    const count = state('count', 'integer')
    const { files } = swiftui.emit({
      version: ir.IR_VERSION,
      components: [
        component({
          state: [declare('count', integer(0)), declare('title', ir.text('Total'))],
          computed: [derive('isEmpty', compare(count, '==', integer(0)))],
          functions: [
            {
              name: 'reset',
              body: [
                {
                  kind: 'if',
                  condition: not(computed('isEmpty', 'boolean')),
                  then: [assign(count, '=', integer(0))],
                  else: [],
                  span,
                },
              ],
              span,
            },
          ],
          view: {
            ...stack(text(state('title', 'string')), button('Reset')),
            axis: 'horizontal',
            spacing: 8,
          },
        }),
      ],
    })
    expect(files[0]?.contents).toBe(`// Generated by Typewing from test

import SwiftUI

struct Example: View {
    @State private var count: Int = 0
    @State private var title: String = "Total"

    private var isEmpty: Bool {
        count == 0
    }

    var body: some View {
        HStack(spacing: 8) {
            Text(verbatim: title)
            Button {
            } label: {
                Text(verbatim: "Reset")
            }
        }
    }

    private func reset() {
        if !isEmpty {
            count = 0
        }
    }
}
`)
  })
})
