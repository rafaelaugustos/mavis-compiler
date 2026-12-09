import * as ir from '@typewing/ir'
import { describe, expect, it } from 'vitest'
import {
  append,
  arrayOf,
  assign,
  button,
  choose,
  component,
  declare,
  declareFunction,
  list,
  literal,
  local,
  member,
  object,
  objectOf,
  parameter,
  state,
} from '../../../test/support/ir.js'
import { sharedArrays } from '../src/index.js'

const names = state('names', arrayOf('string'))
const kept = state('kept', arrayOf('string'))
const ana = literal('Ana', 'string')
const grow = button('Grow', append(names, ana))

function refused(parts: Partial<ir.Component>): string[] {
  return sharedArrays(component(parts)).map(({ code }) => code)
}

describe('arrays', () => {
  it('lets one be stored again in a component that changes none in place', () => {
    const copy = declareFunction('copy', { body: [assign(kept, '=', names)] })
    expect(refused({ functions: [copy] })).toEqual([])
  })

  it('refuses to store one that is already held once any is changed in place', () => {
    const copy = declareFunction('copy', { body: [assign(kept, '=', names)] })
    expect(refused({ functions: [copy], view: grow })).toEqual(['unsupported-sharing'])
  })

  it('takes one that is written where it is stored, whichever branch writes it', () => {
    const ready = state('ready', 'boolean')
    const reset = declareFunction('reset', {
      body: [
        assign(kept, '=', list([ana], 'string')),
        assign(kept, '=', choose(ready, list([], 'string'), list([ana], 'string'))),
      ],
    })
    expect(refused({ functions: [reset], view: grow })).toEqual([])
    const either = assign(kept, '=', choose(ready, list([], 'string'), names))
    expect(
      refused({ functions: [declareFunction('either', { body: [either] })], view: grow }),
    ).toEqual(['unsupported-sharing'])
  })

  it('looks inside the arrays and the objects that hold one, once for each statement', () => {
    const rows = state('rows', arrayOf(arrayOf('string')))
    const group = state('group', objectOf('Group'))
    const pair: ir.ArrayLiteral = {
      kind: 'array',
      elements: [names, kept],
      type: arrayOf(arrayOf('string')),
    }
    const body = [
      append(rows, local('given', arrayOf('string'))),
      assign(rows, '=', pair),
      assign(group, '=', object('Group', { names })),
      assign(member(group, 'names', arrayOf('string')), '=', list([], 'string')),
    ].map((statement, line) => ({
      ...statement,
      span: { ...statement.span, start: { line, column: 1 } },
    }))
    const keep = declareFunction('keep', {
      parameters: [parameter('given', arrayOf('string'))],
      body,
    })
    const lines = sharedArrays(component({ functions: [keep] })).map(({ span }) => span.start.line)
    expect(lines).toEqual([0, 1, 2])
  })

  it('does not mind an array that is only read', () => {
    const count = declare('count', { kind: 'length', of: names, type: { kind: 'integer' } })
    expect(refused({ state: [count], view: grow })).toEqual([])
  })
})
