import { describe, expect, it } from 'vitest'
import * as ir from '@typewing/ir'
import { assign, binary, double, literal, state, withoutSpans } from '../../../test/support/ir.js'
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
        assign(state('count'), '=', binary(state('count'), '*', double(2))),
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
      ir.interpolate([binary(double(1), '+', double(2)), ir.text('a')]),
    )
  })

  it('drops parentheses', () => {
    expect(initial('let total = (1 + 2) * 3')).toEqual(
      binary(binary(double(1), '+', double(2)), '*', double(3)),
    )
  })

  it('reads booleans and plain strings', () => {
    expect(initial('let ready = true')).toEqual(literal(true, 'boolean'))
    expect(initial('let name = `plain`')).toEqual(ir.text('plain'))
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
      refusals('let count = 0\nfunction run() {\n  if (count) {}\n  count %= 2\n  count++\n}'),
    ).toEqual(['3:3 unsupported-statement', '4:9 unsupported-operator'])
  })

  it('refuses operators and types outside the subset', () => {
    expect(refusals('let count = 0\nlet rest = count % 2')).toEqual(['2:18 unsupported-operator'])
    expect(refusals('let items = [1]')).toEqual(['1:5 unsupported-type'])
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
})
