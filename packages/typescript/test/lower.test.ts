import { describe, expect, it } from 'vitest'
import * as ir from '@typewing/ir'
import {
  append,
  arithmetic,
  arrayOf,
  assign,
  choose,
  compare,
  double,
  lengthOf,
  list,
  literal,
  logical,
  negate,
  not,
  state,
  withoutSpans,
} from '../../../test/support/ir.js'
import { lower } from './support/flavor.js'

function body(source: string): ir.Statement[] {
  const { functions, diagnostics } = lower(source)
  expect(diagnostics).toEqual([])
  return withoutSpans(functions[0]!.body)
}

function initial(source: string): ir.Expression {
  const { state, diagnostics } = lower(source)
  expect(diagnostics).toEqual([])
  return state.at(-1)!.initial
}

function refusals(source: string): string[] {
  return lower(source).diagnostics.map(
    ({ code, span }) => `${span.start.line}:${span.start.column} ${code}`,
  )
}

describe('statements', () => {
  it('turns ++ and -- into compound assignments', () => {
    expect(body('let count = 0\nfunction run() { count++; --count }')).toEqual(
      [assign(state('count'), '+=', double(1)), assign(state('count'), '-=', double(1))].map(
        withoutSpans,
      ),
    )
  })

  it('keeps the assignment operator', () => {
    expect(body('let count = 0\nfunction run() { count = count * 2; count /= 4 }')).toEqual(
      [
        assign(state('count'), '=', arithmetic(state('count'), '*', double(2))),
        assign(state('count'), '/=', double(4)),
      ].map(withoutSpans),
    )
  })

  it('calls a function of the component', () => {
    expect(body('function run() { reset() }\nfunction reset() {}')).toEqual([
      { kind: 'call', function: 'reset' },
    ])
  })

  it('appends to a string as JavaScript does', () => {
    const name = state('name', 'string')
    expect(body("let name = ''\nfunction run() { name += 1 }")).toEqual([
      withoutSpans(assign(name, '+=', ir.interpolate([double(1)]))),
    ])
  })

  it('reads else if as an if inside the else', () => {
    const count = state('count')
    const source = `let count = 0
function run() {
  if (count > 9) count = 0
  else if (count < 0) { count = 9 }
  else { count++ }
}`
    expect(body(source)).toEqual([
      {
        kind: 'if',
        condition: compare(count, '>', double(9)),
        then: [withoutSpans(assign(count, '=', double(0)))],
        else: [
          {
            kind: 'if',
            condition: compare(count, '<', double(0)),
            then: [withoutSpans(assign(count, '=', double(9)))],
            else: [withoutSpans(assign(count, '+=', double(1)))],
          },
        ],
      },
    ])
  })

  it('pushes onto an array and replaces it', () => {
    const names = state('names', arrayOf('string'))
    expect(
      body("let names: string[] = []\nfunction run() { names.push('Ana'); names = [] }"),
    ).toEqual(
      [append(names, ir.text('Ana')), assign(names, '=', list([], 'string'))].map(withoutSpans),
    )
  })
})

describe('expressions', () => {
  it('reads a template literal as an interpolation', () => {
    expect(initial('let count = 0\nlet label = `a${count}b`')).toEqual(
      ir.interpolate([ir.text('a'), state('count'), ir.text('b')]),
    )
  })

  it('folds string concatenation into one interpolation', () => {
    expect(initial("let count = 0\nlet label = 'a' + count + 'b' + 'c'")).toEqual(
      ir.interpolate([ir.text('a'), state('count'), ir.text('bc')]),
    )
  })

  it('adds numbers before it joins them to a string', () => {
    expect(initial("let label = 1 + 2 + 'a'")).toEqual(
      ir.interpolate([arithmetic(double(1), '+', double(2)), ir.text('a')]),
    )
  })

  it('drops parentheses', () => {
    expect(initial('let total = (1 + 2) * 3')).toEqual(
      arithmetic(arithmetic(double(1), '+', double(2)), '*', double(3)),
    )
  })

  it('reads booleans and plain strings', () => {
    expect(initial('let ready = true')).toEqual(literal(true, 'boolean'))
    expect(initial('let name = `plain`')).toEqual(ir.text('plain'))
  })

  it('compares with the strict operators', () => {
    const count = state('count')
    expect(initial('let count = 0\nlet same = count === 1')).toEqual(
      compare(count, '==', double(1)),
    )
    expect(initial('let count = 0\nlet other = count !== 1')).toEqual(
      compare(count, '!=', double(1)),
    )
    expect(initial("let name = ''\nlet named = name !== ''")).toEqual(
      compare(state('name', 'string'), '!=', ir.text('')),
    )
  })

  it('combines booleans', () => {
    const [ready, busy] = [state('ready', 'boolean'), state('busy', 'boolean')]
    expect(initial('let ready = true\nlet busy = false\nlet free = ready && !busy')).toEqual(
      logical(ready, '&&', not(busy)),
    )
  })

  it('folds the sign into a number and negates anything else', () => {
    expect(initial('let low = -(-2)')).toEqual(double(2))
    expect(initial('let count = 1\nlet opposite = -count')).toEqual(negate(state('count')))
  })

  it('chooses between two values of one type', () => {
    expect(initial("let ready = true\nlet label = ready ? 'Go' : 'Wait'")).toEqual(
      choose(state('ready', 'boolean'), ir.text('Go'), ir.text('Wait')),
    )
  })

  it('types an array by what it is given to', () => {
    expect(initial('let empty: string[] = []')).toEqual(list([], 'string'))
    expect(initial('let sizes = [1, 2]')).toEqual(list([double(1), double(2)]))
  })

  it('counts the elements of an array and the code units of a string', () => {
    expect(initial('let sizes = [1]\nlet total = sizes.length')).toEqual(
      lengthOf(state('sizes', arrayOf('double'))),
    )
    expect(initial("let name = 'Ana'\nlet letters = name.length")).toEqual(
      lengthOf(state('name', 'string')),
    )
  })
})

describe('refusals', () => {
  it('names the construct it cannot translate, where it is', () => {
    expect(refusals('let count = 0\nfunction run() {\n  count = Math.max(count, 1)\n}')).toEqual([
      '3:11 unsupported-expression',
    ])
  })

  it('reports every refused statement of a body', () => {
    expect(
      refusals('let count = 0\nfunction run() {\n  return\n  count %= 2\n  count++\n}'),
    ).toEqual(['3:3 unsupported-statement', '4:9 unsupported-operator'])
  })

  it('refuses operators and types outside the subset', () => {
    expect(refusals('let count = 0\nlet rest = count % 2')).toEqual(['2:18 unsupported-operator'])
    expect(refusals("let pair: [number, string] = [1, 'a']")).toEqual(['1:5 unsupported-type'])
  })

  it('only assigns state', () => {
    expect(refusals('const fixed = { value: 0 }\nfunction run() { fixed.value = 1 }')).toEqual([
      '1:7 unsupported-type',
      '2:18 unsupported-assignment',
    ])
  })

  it('reports what the type checker rejects', () => {
    expect(refusals("let count = 0\nfunction run() { count = 'one' }")).toEqual(['2:18 typescript'])
  })

  it('takes only a boolean as a condition', () => {
    const source = `let count = 0
let name = ''
function run() {
  if (count) count = 0
  if (name) { count = 1 } else { count = 2 }
}
let label = count ? 'some' : 'none'`
    expect(refusals(source)).toEqual([
      '7:13 unsupported-condition',
      '4:7 unsupported-condition',
      '5:7 unsupported-condition',
    ])
  })

  it('does not guess what a loose or a mixed operator means', () => {
    expect(refusals('let count = 0\nlet same = count == 1')).toEqual(['2:18 unsupported-operator'])
    expect(refusals("let name = ''\nlet first = name < 'm'")).toEqual(['2:13 unsupported-operands'])
    expect(refusals("let name = ''\nlet shown = name || 'Nobody'")).toEqual([
      '2:13 unsupported-operands',
    ])
    expect(refusals('let count = 0\nlet none = !count')).toEqual(['2:12 unsupported-operands'])
    expect(refusals("let ready = true\nlet mixed = `${ready ? 'yes' : 0}`")).toEqual([
      '2:16 unsupported-operands',
    ])
  })

  it('takes one plain value in a push', () => {
    const source = `let names = ['Ana']
function run() {
  names.push('Bia', 'Caio')
  names.push(...names)
  names = [...names, 'Davi']
}`
    expect(refusals(source)).toEqual([
      '3:3 unsupported-statement',
      '4:3 unsupported-statement',
      '5:12 unsupported-expression',
    ])
  })
})
