import { describe, expect, it } from 'vitest'
import * as ir from '@typewing/ir'
import {
  assign,
  binary,
  component,
  declare,
  double,
  integer,
  span,
  state,
  text,
  toDouble,
} from '../../../test/support/ir.js'
import { narrowIntegers } from '../src/index.js'

function run(...body: ir.Statement[]): ir.FunctionDeclaration {
  return { name: 'run', body, span }
}

describe('narrowIntegers', () => {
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
            assign(state('second'), '=', binary(state('second'), '/', double(2))),
          ),
        ],
      }),
    )
    expect(narrowed.state.map((declared) => declared.type.kind)).toEqual(['double', 'double'])
  })

  it('counts a write made from the view', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('ratio', double(1))],
        view: {
          kind: 'button',
          label: ir.text('Halve'),
          action: [assign(state('ratio'), '/=', double(2))],
          span,
        },
      }),
    )
    expect(narrowed.state[0]!.type.kind).toBe('double')
  })

  it('converts an integer where it meets a double', () => {
    const narrowed = narrowIntegers(
      component({
        state: [declare('count', double(2)), declare('total', double(0.5))],
        functions: [
          run(
            assign(state('total'), '=', binary(state('total'), '*', state('count'))),
            assign(state('total'), '=', binary(state('count'), '+', double(1))),
            assign(state('total'), '+=', double(1)),
          ),
        ],
      }),
    )
    const count = state('count', 'integer')
    expect(narrowed.functions[0]!.body).toEqual([
      assign(state('total'), '=', binary(state('total'), '*', toDouble(count))),
      assign(state('total'), '=', toDouble(binary(count, '+', integer(1), 'integer'))),
      assign(state('total'), '+=', double(1)),
    ])
  })
})
