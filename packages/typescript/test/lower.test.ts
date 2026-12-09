import { describe, expect, it } from 'vitest'
import * as ir from '@typewing/ir'
import {
  append,
  arithmetic,
  arrayOf,
  assign,
  call,
  choose,
  compare,
  double,
  giveBack,
  invoke,
  lengthOf,
  list,
  literal,
  local,
  logical,
  member,
  model,
  negate,
  not,
  object,
  objectOf,
  span,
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
      { kind: 'call', function: 'reset', arguments: [] },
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
      refusals('let count = 0\nfunction run() {\n  for (;;) {}\n  count %= 2\n  count++\n}'),
    ).toEqual(['3:3 unsupported-statement', '4:9 unsupported-operator'])
  })

  it('refuses operators and types outside the subset', () => {
    expect(refusals('let count = 0\nlet rest = count % 2')).toEqual(['2:18 unsupported-operator'])
    expect(refusals("let pair: [number, string] = [1, 'a']")).toEqual(['1:5 unsupported-type'])
  })

  it('only assigns state and the fields of an object', () => {
    expect(refusals('function run(amount: number) { amount = 1 }')).toEqual([
      '1:32 unsupported-assignment',
    ])
    expect(refusals("let names = ['Ana']\nfunction run() { names.length = 0 }")).toEqual([
      '2:18 unsupported-assignment',
    ])
  })

  it('says which name it cannot read', () => {
    const { diagnostics } = lower('let count = 0\nfunction run() { count = NaN }')
    expect(diagnostics.map(({ message }) => message)).toEqual([
      'NaN is not a state, a computed value or a local, so it cannot be read here',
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

describe('functions', () => {
  const amount = local('amount')

  it('binds a parameter as a local of the body', () => {
    expect(body('let count = 0\nfunction add(amount: number) { count += amount }')).toEqual([
      withoutSpans(assign(state('count'), '+=', amount)),
    ])
  })

  it('passes arguments in a call made for what it does', () => {
    const source =
      'function run() { add(2) }\nlet count = 0\nfunction add(amount: number) { count += amount }'
    expect(body(source)).toEqual([withoutSpans(call('add', double(2)))])
  })

  it('returns a value from a function that gives one', () => {
    const { functions, diagnostics } = lower(
      'function half(amount: number) { if (amount === 0) return 0\n return amount / 2 }',
    )
    expect(diagnostics).toEqual([])
    expect(functions[0]!.result).toEqual({ kind: 'double' })
    expect(withoutSpans(functions[0]!.body)).toEqual(
      withoutSpans([
        {
          kind: 'if',
          condition: compare(amount, '==', double(0)),
          then: [giveBack(double(0))],
          else: [],
          span,
        },
        giveBack(arithmetic(amount, '/', double(2))),
      ]),
    )
  })

  it('reads the result of a call as a value', () => {
    const source =
      'let count = 0\nfunction run() { count = twice(count) + 1 }\nfunction twice(value: number) { return value * 2 }'
    expect(body(source)).toEqual([
      withoutSpans(
        assign(state('count'), '=', arithmetic(invoke('twice', [state('count')]), '+', double(1))),
      ),
    ])
  })

  it('ends a function that gives nothing with a bare return', () => {
    expect(body('let count = 0\nfunction run() { if (count > 1) return\n count++ }')).toEqual(
      withoutSpans([
        {
          kind: 'if',
          condition: compare(state('count'), '>', double(1)),
          then: [giveBack()],
          else: [],
          span,
        },
        assign(state('count'), '+=', double(1)),
      ]),
    )
  })

  it('refuses a result where there is none to use, and a value where none is given back', () => {
    expect(
      refusals('let count = 0\nfunction run() { count = reset() as never }\nfunction reset() {}'),
    ).toEqual(['2:26 unsupported-expression'])
    expect(refusals('let count = 0\nfunction run() { count = Math.abs(count) }')).toEqual([
      '2:26 unsupported-expression',
    ])
  })
})

describe('objects', () => {
  const POINT = 'interface Point { x: number; y: number }\n'
  const point = objectOf('Point')
  const origin = state('origin', point)

  it('declares a model for an interface', () => {
    const { models, diagnostics } = lower(`${POINT}interface Shape { at: Point; names: string[] }`)
    expect(diagnostics).toEqual([])
    expect(withoutSpans(models)).toEqual(
      withoutSpans([
        model('Point', { x: 'double', y: 'double' }),
        model('Shape', { at: point, names: arrayOf('string') }),
      ]),
    )
  })

  it('writes the fields of a new object in the order of its model', () => {
    expect(initial(`${POINT}let origin: Point = { y: 2, x: 1 }`)).toEqual(
      object('Point', { x: double(1), y: double(2) }),
    )
  })

  it('takes a parameter named like a field as that field', () => {
    expect(
      body(
        `${POINT}let origin: Point = { x: 0, y: 0 }\nfunction move(x: number) { origin = { x, y: 0 } }`,
      ),
    ).toEqual([withoutSpans(assign(origin, '=', object('Point', { x: local('x'), y: double(0) })))])
  })

  it('reads and assigns a field, through however many objects', () => {
    const source = `${POINT}interface Line { from: Point }
let line: Line = { from: { x: 0, y: 0 } }
function run(to: Point) { line.from.x = to.x + 1; to.y++ }`
    const from = member(state('line', objectOf('Line')), 'from', point)
    const to = local('to', point)
    expect(body(source)).toEqual(
      withoutSpans([
        assign(member(from, 'x'), '=', arithmetic(member(to, 'x'), '+', double(1))),
        assign(member(to, 'y'), '+=', double(1)),
      ]),
    )
  })

  it('appends to an array that a field holds', () => {
    const source = `interface Group { names: string[] }
let group: Group = { names: [] }
function run() { group.names.push('Ana') }`
    const names = member(state('group', objectOf('Group')), 'names', arrayOf('string'))
    expect(body(source)).toEqual([withoutSpans(append(names, literal('Ana', 'string')))])
  })

  it('compares two objects as the one object they may be', () => {
    const source = `${POINT}let origin: Point = { x: 0, y: 0 }\nlet same = false\nfunction run(other: Point) { same = other === origin }`
    expect(body(source)).toEqual([
      withoutSpans(
        assign(state('same', 'boolean'), '=', compare(local('other', point), '==', origin)),
      ),
    ])
  })

  it('takes an object only as its own model', () => {
    const source = `${POINT}interface Place { x: number; y: number; name: string }
let origin: Point = { x: 0, y: 0 }
function run(place: Place) { origin = place }`
    const { diagnostics } = lower(source)
    expect(diagnostics.map(({ code, message }) => `${code}: ${message}`)).toEqual([
      'unsupported-type: This is a Place where a Point is expected, which is not supported yet',
    ])
  })

  it('refuses what it cannot take for an object or one of its fields', () => {
    expect(
      refusals(`${POINT}let origin: Point = { x: 0, y: 0 }\nlet copy: Point = { ...origin }`),
    ).toEqual(['3:21 unsupported-expression'])
    expect(refusals('let loose = { x: 0 }')).toEqual(['1:5 unsupported-type'])
    expect(refusals(`${POINT}let origin: Point = { x: 0, y: 0 }\nlet size = origin.z`)).toEqual([
      '3:19 typescript',
    ])
    expect(
      refusals("let name = ''\nlet size = 0\nfunction run() { size = name.at.length }"),
    ).toEqual(['3:30 unsupported-expression'])
  })
})

describe('types', () => {
  it('takes a union of values of one kind as that kind', () => {
    expect(initial("let filter: 'all' | 'done' = 'all'").type).toEqual({ kind: 'string' })
    expect(initial('let level: 1 | 2 | 3 = 1').type).toEqual({ kind: 'double' })
    expect(refusals("let mixed: 'all' | 1 = 1")).toEqual(['1:5 unsupported-type'])
  })
})
