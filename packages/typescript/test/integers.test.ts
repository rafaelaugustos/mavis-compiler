import { describe, expect, it } from 'vitest'
import * as ir from '@typewing/ir'
import {
  append,
  arithmetic,
  arrayOf,
  assign,
  button,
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
  local,
  span,
  stack,
  state,
  text,
  toDouble,
  watch,
} from '../../../test/support/ir.js'
import { narrowIntegers } from '../src/index.js'

function run(...body: ir.Statement[]): ir.FunctionDeclaration {
  return { name: 'run', body, span }
}

function kinds(declared: { name: string; type: ir.Type }[]): Record<string, string> {
  const show = (type: ir.Type): string =>
    type.kind === 'array' ? `[${show(type.element)}]` : type.kind
  return Object.fromEntries(declared.map(({ name, type }) => [name, show(type)]))
}

describe('state', () => {
  it('holds a counter as an integer everywhere it is used', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(0))],
        functions: [run(assign(state('count'), '+=', double(1)))],
        view: text(ir.interpolate([ir.text('Count: '), state('count')])),
      }),
    )
    expect(narrowed.state).toEqual([declare('count', integer(0))])
    expect(narrowed.functions).toEqual([run(assign(state('count', 'integer'), '+=', integer(1)))])
    expect(narrowed.view).toEqual(
      text(ir.interpolate([ir.text('Count: '), state('count', 'integer')])),
    )
  })

  it('keeps a double when the state is divided', () => {
    const original = component({
      state: [declare('half', double(8))],
      functions: [run(assign(state('half'), '/=', double(2)))],
    })
    expect(narrowIntegers(original)).toEqual(original)
  })

  it('keeps a double when a value has a fraction', () => {
    const original = component({
      state: [declare('price', double(0))],
      functions: [run(assign(state('price'), '=', double(9.5)))],
    })
    expect(narrowIntegers(original)).toEqual(original)
  })

  it('follows a double through the states it is assigned to', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('first', double(0)), declare('second', double(0))],
        functions: [
          run(
            assign(state('first'), '=', state('second')),
            assign(state('second'), '=', arithmetic(state('second'), '/', double(2))),
          ),
        ],
      }),
    )
    expect(kinds(narrowed.state)).toEqual({ first: 'double', second: 'double' })
  })

  it('counts a write made from the view', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('ratio', double(1))],
        view: button('Halve', assign(state('ratio'), '/=', double(2))),
      }),
    )
    expect(kinds(narrowed.state)).toEqual({ ratio: 'double' })
  })

  it('converts an integer where it meets a double', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(2)), declare('total', double(0.5))],
        functions: [
          run(
            assign(state('total'), '=', arithmetic(state('total'), '*', state('count'))),
            assign(state('total'), '=', arithmetic(state('count'), '+', double(1))),
            assign(state('total'), '+=', double(1)),
          ),
        ],
      }),
    )
    const count = state('count', 'integer')
    expect(narrowed.functions[0]!.body).toEqual([
      assign(state('total'), '=', arithmetic(state('total'), '*', toDouble(count))),
      assign(state('total'), '=', toDouble(arithmetic(count, '+', integer(1), 'integer'))),
      assign(state('total'), '+=', double(1)),
    ])
  })
})

describe('computed values', () => {
  it('holds an integer when what it is derived from is one', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(1))],
        computed: [
          derive('twice', arithmetic(state('count'), '*', double(2))),
          derive('half', arithmetic(state('count'), '/', double(2))),
        ],
      }),
    )
    const count = state('count', 'integer')
    expect(narrowed.computed).toEqual([
      derive('twice', arithmetic(count, '*', integer(2), 'integer')),
      derive('half', arithmetic(toDouble(count), '/', double(2))),
    ])
  })

  it('makes a double of the state it is assigned to', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(1)), declare('shown', double(0))],
        computed: [derive('half', arithmetic(state('count'), '/', double(2)))],
        functions: [run(assign(state('shown'), '=', computed('half')))],
      }),
    )
    expect(kinds(narrowed.state)).toEqual({ count: 'integer', shown: 'double' })
  })
})

describe('comparisons', () => {
  it('compares integers as integers and anything else as doubles', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(1)), declare('ratio', double(0.5))],
        computed: [
          derive('isFirst', compare(state('count'), '==', double(1))),
          derive('isOver', compare(state('count'), '>', state('ratio'))),
        ],
      }),
    )
    const count = state('count', 'integer')
    expect(narrowed.computed.map(({ value }) => value)).toEqual([
      compare(count, '==', integer(1)),
      compare(toDouble(count), '>', state('ratio')),
    ])
  })

  it('counts a length as an integer and converts it next to a double', () => {
    const names = state('names', arrayOf('string'))
    const narrowed = narrowIntegers(
      component({
        state: [declare('names', list([], 'string'))],
        computed: [
          derive('next', arithmetic(lengthOf(names), '+', double(1))),
          derive('share', arithmetic(double(1), '/', lengthOf(names))),
        ],
      }),
    )
    expect(narrowed.computed).toEqual([
      derive('next', arithmetic(lengthOf(names), '+', integer(1), 'integer')),
      derive('share', arithmetic(double(1), '/', toDouble(lengthOf(names)))),
    ])
  })
})

describe('arrays', () => {
  it('holds integers when every element it is given is one', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('sizes', list([double(1), double(2)]))],
        functions: [run(append(state('sizes', arrayOf('double')), double(3)))],
      }),
    )
    const sizes = state('sizes', arrayOf('integer'))
    expect(narrowed.state).toEqual([declare('sizes', list([integer(1), integer(2)], 'integer'))])
    expect(narrowed.functions).toEqual([run(append(sizes, integer(3)))])
  })

  it('holds doubles once one element has a fraction', () => {
    const original = component({
      state: [declare('prices', list([double(1), double(2)]))],
      functions: [run(append(state('prices', arrayOf('double')), double(2.5)))],
    })
    expect(narrowIntegers(original)).toEqual(original)
  })

  it('converts every element of an integer array given to a double one', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('sizes', list([double(1)])), declare('prices', list([double(0.5)]))],
        functions: [
          run(assign(state('prices', arrayOf('double')), '=', state('sizes', arrayOf('double')))),
        ],
      }),
    )
    expect(narrowed.functions).toEqual([
      run(
        assign(
          state('prices', arrayOf('double')),
          '=',
          toDouble(state('sizes', arrayOf('integer')), arrayOf('double')),
        ),
      ),
    ])
  })
})

describe('locals', () => {
  it('gives an item the type of the array and counts positions in integers', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('sizes', list([double(1)])), declare('prices', list([double(0.5)]))],
        view: stack(
          each({
            items: state('sizes', arrayOf('double')),
            item: 'size',
            index: 'position',
            children: [text(ir.interpolate([local('size'), local('position', 'integer')]))],
          }),
          each({
            items: state('prices', arrayOf('double')),
            item: 'size',
            children: [text(ir.interpolate([local('size')]))],
          }),
        ),
      }),
    )
    expect(narrowed.view).toEqual(
      stack(
        each({
          items: state('sizes', arrayOf('integer')),
          item: 'size',
          index: 'position',
          children: [
            text(ir.interpolate([local('size', 'integer'), local('position', 'integer')])),
          ],
        }),
        each({
          items: state('prices', arrayOf('double')),
          item: 'size',
          children: [text(ir.interpolate([local('size')]))],
        }),
      ),
    )
  })

  it('counts what an item is added to', () => {
    const narrowed = narrowIntegers(
      component({
        state: [
          declare('prices', list([double(0.5)])),
          declare('total', double(0)),
          declare('picked', double(0)),
        ],
        view: each({
          items: state('prices', arrayOf('double')),
          item: 'price',
          index: 'position',
          children: [
            button(
              'Add',
              assign(state('total'), '+=', local('price')),
              assign(state('picked'), '=', local('position', 'integer')),
            ),
          ],
        }),
      }),
    )
    expect(kinds(narrowed.state)).toEqual({
      prices: '[double]',
      total: 'double',
      picked: 'integer',
    })
  })

  it('gives the values of a watcher the type of what it watches', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(0)), declare('last', double(0))],
        watchers: [
          watch({
            source: state('count'),
            value: 'value',
            previous: 'previous',
            body: [assign(state('last'), '=', local('previous'))],
          }),
        ],
      }),
    )
    expect(kinds(narrowed.state)).toEqual({ count: 'integer', last: 'integer' })
    expect(narrowed.watchers[0]!.body).toEqual([
      assign(state('last', 'integer'), '=', local('previous', 'integer')),
    ])
  })
})
