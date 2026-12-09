import { describe, expect, it } from 'vitest'
import { integer, state } from '../../../test/support/ir.js'
import { interpolate, text } from '../src/index.js'

describe('interpolate', () => {
  it('joins neighbouring text and drops empty text', () => {
    const count = state('count', 'integer')
    expect(interpolate([text('a'), text('b'), text(''), count, text('c')])).toEqual({
      kind: 'interpolation',
      parts: [text('ab'), count, text('c')],
      type: { kind: 'string' },
    })
  })

  it('flattens an interpolation inside another', () => {
    const inner = interpolate([text('a'), integer(1)])
    expect(interpolate([inner, text('b')])).toEqual(interpolate([text('a'), integer(1), text('b')]))
  })

  it('returns a lone string as it is', () => {
    const title = state('title', 'string')
    expect(interpolate([title])).toBe(title)
    expect(interpolate([text('a'), text('b')])).toEqual(text('ab'))
    expect(interpolate([])).toEqual(text(''))
  })

  it('still converts a lone value that is not a string', () => {
    expect(interpolate([integer(1)])).toEqual({
      kind: 'interpolation',
      parts: [integer(1)],
      type: { kind: 'string' },
    })
  })
})
