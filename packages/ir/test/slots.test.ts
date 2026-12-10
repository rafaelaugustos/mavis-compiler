import { describe, expect, it } from 'vitest'
import { component, layers, show, span, stack, text } from '../../../test/support/ir.js'
import {
  DEFAULT_SLOT,
  slotAnswers,
  slotFillings,
  slotHolders,
  viewAnswers,
  text as words,
  type Component,
  type Instance,
  type Slot,
  type View,
} from '../src/index.js'

const label = (content: string) => text(words(content))

function outlet(name = DEFAULT_SLOT, ...fallback: View[]): Slot {
  return { kind: 'slot', name, fallback, span }
}

function giving(shown: string, given: Record<string, View[]>): Instance {
  return {
    ...show(shown),
    slots: Object.entries(given).map(([slot, children]) => ({ slot, children, span })),
  }
}

function moduleOf(...components: Component[]): Map<string, Component> {
  return new Map(components.map((each) => [each.name, each]))
}

const card = component({
  name: 'Card',
  slots: [
    { name: DEFAULT_SLOT, fallback: false, span },
    { name: 'footer', fallback: true, span },
  ],
  view: stack(outlet(), layers(outlet('footer', label('None')))),
})

describe('what a slot can show', () => {
  it('is what each place gives it, and the fallback where a place gives it nothing', () => {
    const page = component({
      name: 'Page',
      view: stack(
        giving('Card', { [DEFAULT_SLOT]: [label('One')], footer: [label('Two')] }),
        giving('Card', { [DEFAULT_SLOT]: [label('Three')] }),
      ),
    })
    const components = moduleOf(card, page)
    expect(slotFillings(components, 'Card', DEFAULT_SLOT)).toEqual([
      { owner: 'Page', views: [label('One')] },
      { owner: 'Page', views: [label('Three')] },
    ])
    expect(slotFillings(components, 'Card', 'footer')).toEqual([
      { owner: 'Page', views: [label('Two')] },
      { owner: 'Card', views: [label('None')] },
    ])
  })

  it('is its fallback when nothing shows the component', () => {
    expect(slotFillings(moduleOf(card), 'Card', 'footer')).toEqual([
      { owner: 'Card', views: [label('None')] },
    ])
    expect(slotFillings(moduleOf(card), 'Card', DEFAULT_SLOT)).toEqual([
      { owner: 'Card', views: [] },
    ])
  })
})

describe('what holds a slot', () => {
  it('is the nearest layout around it', () => {
    const components = moduleOf(card)
    expect(slotHolders(components, 'Card', DEFAULT_SLOT)).toMatchObject([{ kind: 'stack' }])
    expect(slotHolders(components, 'Card', 'footer')).toMatchObject([{ kind: 'layers' }])
  })

  it('is where the slot it is given on to is held', () => {
    const frame = component({
      name: 'Frame',
      slots: [{ name: DEFAULT_SLOT, fallback: false, span }],
      view: stack(giving('Card', { footer: [outlet()] })),
    })
    expect(slotHolders(moduleOf(card, frame), 'Frame', DEFAULT_SLOT)).toMatchObject([
      { kind: 'layers' },
    ])
  })
})

describe('the answers of a test for views with slots', () => {
  const isLong = (views: View[]) =>
    views.some((view) => view.kind === 'text' && JSON.stringify(view.content).includes('Long'))

  it('are one when every filling agrees', () => {
    const page = component({
      name: 'Page',
      view: stack(giving('Card', { [DEFAULT_SLOT]: [label('Long')] })),
    })
    expect([...slotAnswers(moduleOf(card, page), 'Card', DEFAULT_SLOT, isLong)]).toEqual([true])
  })

  it('are both when some filling answers differently', () => {
    const page = component({
      name: 'Page',
      view: stack(
        giving('Card', { [DEFAULT_SLOT]: [label('Long')] }),
        giving('Card', { [DEFAULT_SLOT]: [label('Short')] }),
      ),
    })
    const answers = viewAnswers(moduleOf(card, page), 'Card', [outlet()], isLong)
    expect([...answers].sort()).toEqual([false, true])
  })

  it('follow a slot given on to another component', () => {
    const frame = component({
      name: 'Frame',
      slots: [{ name: DEFAULT_SLOT, fallback: false, span }],
      view: stack(giving('Card', { [DEFAULT_SLOT]: [outlet()] })),
    })
    const page = component({
      name: 'Page',
      view: stack(giving('Frame', { [DEFAULT_SLOT]: [label('Long')] })),
    })
    const components = moduleOf(card, frame, page)
    expect([...slotAnswers(components, 'Card', DEFAULT_SLOT, isLong)]).toEqual([true])
  })

  it('stop where a slot is given back to itself', () => {
    const loop = component({
      name: 'Loop',
      slots: [{ name: DEFAULT_SLOT, fallback: false, span }],
      view: stack(giving('Loop', { [DEFAULT_SLOT]: [outlet()] }), outlet()),
    })
    expect([...slotAnswers(moduleOf(loop), 'Loop', DEFAULT_SLOT, isLong)]).toEqual([false])
  })
})
