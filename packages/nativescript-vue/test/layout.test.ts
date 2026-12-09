import * as ir from '@rafaelaugusto/typewing-ir'
import { AuthoredFile } from '@rafaelaugusto/typewing-typescript'
import { describe, expect, it } from 'vitest'
import { assign, literal, show, span, state } from '../../../test/support/ir.js'
import type { Element, Node } from '../src/element.js'
import { resolveView } from '../src/elements/index.js'
import { SCREEN, type Room } from '../src/elements/room.js'
import { readSheet } from '../src/style/sheet.js'

function element(
  tag: string,
  attributes: Record<string, string> = {},
  ...children: Node[]
): Element {
  return {
    kind: 'element',
    tag,
    attributes: Object.entries(attributes).map(([name, value]) => ({
      name,
      value: ir.text(value),
      span,
    })),
    events: [],
    model: undefined,
    children,
    span,
  }
}

function tapped(node: Element, ...action: ir.Statement[]): Element {
  return { ...node, events: [{ name: 'tap', action, span }] }
}

const label = (attributes: Record<string, string> = {}) => element('Label', attributes)

function resolve(node: Node, room: Room = SCREEN, css = '') {
  const diagnostics: ir.Diagnostic[] = []
  const shown: [string, Room][] = []
  const view = resolveView(node, {
    diagnostics,
    sheet: readSheet([{ text: css, offset: 0 }], new AuthoredFile('Card.vue', css), diagnostics),
    room,
    isRoot: true,
    shows: ({ component }, at) => shown.push([component, at]),
  })
  return { view, shown, refused: diagnostics.map(({ code }) => code) }
}

/** The styles of the children of a layout, which is laid out as a screen. */
function inside(tag: string, attributes: Record<string, string>, ...children: Node[]): ir.Style[] {
  const { view, refused } = resolve(element(tag, attributes, ...children))
  expect(refused).toEqual([])
  if (view?.kind !== 'stack') throw new Error(`${tag} is not a stack`)
  return view.children.map((child) => ('style' in child ? child.style : {}))
}

function styleOf(node: Node, room?: Room): ir.Style {
  const { view, refused } = resolve(node, room)
  expect(refused).toEqual([])
  if (!view || !('style' in view)) throw new Error('No view with a style')
  return view.style
}

describe('the room an element has', () => {
  it('fills a screen both ways', () => {
    expect(styleOf(element('StackLayout'))).toEqual({ width: 'fill', height: 'fill' })
  })

  it('fills a stack across it and takes what it needs along it', () => {
    expect(inside('StackLayout', {}, label(), element('StackLayout'))).toEqual([
      { width: 'fill' },
      { width: 'fill' },
    ])
    expect(inside('StackLayout', { orientation: 'horizontal' }, label())).toEqual([
      { height: 'fill' },
    ])
  })

  it('stands where it is told to instead of stretching', () => {
    expect(
      inside(
        'StackLayout',
        {},
        label({ horizontalAlignment: 'center' }),
        label({ horizontalAlignment: 'right' }),
        label({ horizontalAlignment: 'left', verticalAlignment: 'bottom' }),
      ),
    ).toEqual([{ horizontal: 'center' }, { horizontal: 'end' }, { horizontal: 'start' }])
    expect(
      inside('StackLayout', { orientation: 'horizontal' }, label({ verticalAlignment: 'middle' })),
    ).toEqual([{ vertical: 'center' }])
  })

  it('keeps a size it is given and stands in the middle unless told otherwise', () => {
    expect(
      inside(
        'StackLayout',
        {},
        label({ width: '120' }),
        label({ width: '120', horizontalAlignment: 'right' }),
        label({ height: '40' }),
      ),
    ).toEqual([
      { width: 120, horizontal: 'center' },
      { width: 120, horizontal: 'end' },
      { width: 'fill', height: 40 },
    ])
  })

  it('is the room of whatever is under a condition or a repetition', () => {
    const when: Node = {
      kind: 'when',
      condition: literal(true, 'boolean'),
      then: [label()],
      else: [label({ width: '10' })],
      span,
    }
    const { view } = resolve(element('StackLayout', {}, when))
    expect(view).toMatchObject({
      children: [{ then: [{ style: { width: 'fill' } }], else: [{ style: { width: 10 } }] }],
    })
  })

  it('is told to whoever lays out a component that is shown there', () => {
    const badge: Node = { kind: 'instance', shown: show('Badge'), attributes: [], span }
    const row = element('StackLayout', { orientation: 'horizontal' }, badge)
    expect(resolve(element('StackLayout', {}, badge, row)).shown).toEqual([
      ['Badge', { width: 'room', height: 'content' }],
      ['Badge', { width: 'content', height: 'room' }],
    ])
  })
})

describe('what an element is drawn with', () => {
  it('has its margin, its padding, its colors, its corners and its font', () => {
    const css = '.card { margin: 8 16; padding: 4; background-color: #fff; border-radius: 12 }'
    const { view } = resolve(
      element('Label', {
        class: 'card',
        color: '#000',
        opacity: '0.5',
        fontSize: '20',
        fontWeight: '600',
      }),
      { width: 'content', height: 'content' },
      css,
    )
    expect(view).toMatchObject({
      style: {
        margin: { top: 8, trailing: 16, bottom: 8, leading: 16 },
        padding: { top: 4, trailing: 4, bottom: 4, leading: 4 },
        background: { red: 255, green: 255, blue: 255, alpha: 1 },
        cornerRadius: 12,
        color: { red: 0, green: 0, blue: 0, alpha: 1 },
        opacity: 0.5,
        fontSize: 20,
        fontWeight: 600,
      },
    })
  })

  it('says nothing of a margin or a radius of zero', () => {
    expect(
      styleOf(label({ margin: '0', borderRadius: '0' }), { width: 'content', height: 'content' }),
    ).toEqual({})
  })

  it('keeps a label to one line, at the left, until it is told otherwise', () => {
    expect(resolve(label()).view).toMatchObject({ alignment: 'start', wraps: false })
    expect(resolve(label({ textWrap: 'true', textAlignment: 'center' })).view).toMatchObject({
      alignment: 'center',
      wraps: true,
    })
  })

  it('refuses what only text has on what holds no text of its own', () => {
    expect(resolve(element('StackLayout', { textAlignment: 'center' })).refused).toEqual([
      'unsupported-style',
    ])
    expect(resolve(element('StackLayout', { color: 'red', fontSize: '20' })).refused).toEqual([])
  })
})

describe('a grid', () => {
  const columns = (written: string, ...children: Node[]) =>
    resolve(element('GridLayout', { columns: written }, ...children)).view

  it('is a row whose * columns fill, auto ones fit and numbers are points', () => {
    const view = columns(
      '*, auto 40',
      label({ col: '2', text: 'Sized' }),
      label({ text: 'Wide' }),
      label({ col: '1', text: 'Fits' }),
    )
    expect(view).toMatchObject({
      kind: 'stack',
      axis: 'horizontal',
      children: [
        { content: ir.interpolate([ir.text('Wide')]), style: { width: 'fill', height: 'fill' } },
        { content: ir.interpolate([ir.text('Fits')]), style: { height: 'fill' } },
        { content: ir.interpolate([ir.text('Sized')]), style: { width: 40, height: 'fill' } },
      ],
    })
  })

  it('is a column of rows where the grid has a height to share', () => {
    const { view, refused } = resolve(
      element('GridLayout', { rows: 'auto, *' }, label({ row: '1' }), label()),
    )
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      axis: 'vertical',
      children: [{ style: { width: 'fill' } }, { style: { width: 'fill', height: 'fill' } }],
    })
  })

  it('takes the one row of its columns as said, where that is the height it has anyway', () => {
    const grid = (attributes: Record<string, string>) =>
      element('GridLayout', { columns: '*, auto', ...attributes }, label(), label({ col: '1' }))
    expect(resolve(element('StackLayout', {}, grid({ rows: 'auto' }))).refused).toEqual([])
    expect(resolve(grid({ rows: '*' })).refused).toEqual([])
    expect(resolve(grid({ rows: 'auto' })).refused).toEqual(['unsupported-grid'])
    expect(resolve(grid({ rows: 'auto, auto' })).refused).toEqual(['unsupported-grid'])
  })

  it('places a component it shows by the column it is given', () => {
    const badge: Node = {
      kind: 'instance',
      shown: show('Badge'),
      attributes: [{ name: 'col', value: ir.text('1'), span }],
      span,
    }
    const { shown, refused } = resolve(
      element('GridLayout', { columns: '*, auto' }, label(), badge),
    )
    expect(refused).toEqual([])
    expect(shown).toEqual([['Badge', { width: 'content', height: 'room' }]])
  })

  it('refuses a * column where the grid is only as wide as what it holds', () => {
    const row = element(
      'StackLayout',
      { orientation: 'horizontal' },
      element('GridLayout', { columns: '*, auto' }, label(), label({ col: '1' })),
    )
    expect(resolve(row).refused).toEqual(['unsupported-grid'])
  })
})

describe('a grid with no rows and no columns', () => {
  it('has its children one over another, each with the whole of it', () => {
    const { view, refused } = resolve(
      element('GridLayout', {}, label(), label({ verticalAlignment: 'bottom', width: '40' })),
    )
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      kind: 'layers',
      style: { width: 'fill', height: 'fill' },
      children: [
        { style: { width: 'fill', height: 'fill' } },
        { style: { width: 40, horizontal: 'center', vertical: 'end' } },
      ],
    })
  })

  it('is one cell as well when its one row and its one column are said', () => {
    const grid = element('GridLayout', { rows: '*', columns: '*' }, label(), label())
    expect(resolve(grid).view).toMatchObject({ kind: 'layers' })
  })

  it('has room for what is under a condition', () => {
    const when: Node = {
      kind: 'when',
      condition: literal(true, 'boolean'),
      then: [label()],
      else: [],
      span,
    }
    const { view, refused } = resolve(element('GridLayout', {}, label(), when))
    expect(refused).toEqual([])
    expect(view).toMatchObject({ children: [{}, { then: [{ style: { width: 'fill' } }] }] })
  })
})

describe('a scroll view', () => {
  it('gives what it holds its width, and as much height as that needs', () => {
    const { view, refused } = resolve(element('ScrollView', {}, element('StackLayout')))
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      kind: 'scroll',
      axis: 'vertical',
      style: { width: 'fill', height: 'fill' },
      content: { kind: 'stack', style: { width: 'fill' } },
    })
    expect(view).not.toHaveProperty('content.style.height')
  })

  it('goes sideways when it is told to', () => {
    const across = element('ScrollView', { orientation: 'horizontal' }, element('StackLayout'))
    const { view } = resolve(across)
    expect(view).toMatchObject({ axis: 'horizontal', content: { style: { height: 'fill' } } })
    expect(view).not.toHaveProperty('content.style.width')
  })

  it('needs a height where the layout around it has none to give', () => {
    const inStack = (attributes: Record<string, string>) =>
      resolve(element('StackLayout', {}, element('ScrollView', attributes, label())))
    expect(inStack({}).refused).toEqual(['unsupported-layout'])
    expect(inStack({ height: '200' }).refused).toEqual([])
    expect(resolve(element('ScrollView', { verticalAlignment: 'top' }, label())).refused).toEqual([
      'unsupported-layout',
    ])
  })

  it('holds one element', () => {
    expect(resolve(element('ScrollView', {}, label(), label())).refused).toEqual([
      'unexpected-children',
    ])
  })
})

describe('an image', () => {
  const star = (attributes: Record<string, string> = {}) =>
    element('Image', { src: 'sys://star.fill', width: '24', height: '24', ...attributes })

  it('is a symbol of the system, in the color it is tinted with', () => {
    expect(resolve(star({ tintColor: '#ff9500' })).view).toEqual({
      kind: 'image',
      source: { kind: 'symbol', name: 'star.fill' },
      tint: { red: 255, green: 149, blue: 0, alpha: 1 },
      style: { width: 24, height: 24, horizontal: 'center', vertical: 'center' },
      span,
    })
    expect(resolve(star()).view).toMatchObject({ tint: undefined })
  })

  it('is refused when it is a file, or has no size', () => {
    expect(resolve(star({ src: '~/logo.png' })).refused).toEqual(['unsupported-image'])
    expect(resolve(star({ src: 'sys://' })).refused).toEqual(['unsupported-image'])
    expect(resolve(element('Image', { src: 'sys://star', width: '24' })).refused).toEqual([
      'unsupported-image',
    ])
  })
})

describe('glass', () => {
  it('is the background of a grid, a capsule that does not answer to touch unless told', () => {
    const { view, refused } = resolve(element('GlassView', { padding: '12' }, label()))
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      kind: 'layers',
      style: { glass: { variant: 'regular', isInteractive: false } },
    })
    expect(view).not.toHaveProperty('style.glass.cornerRadius')
    expect(view).not.toHaveProperty('style.glass.tint')
  })

  it('is as it is told to be', () => {
    const told = {
      glassStyle: 'clear',
      glassRadius: '20',
      glassTint: '#007aff',
      glassInteractive: 'true',
      glassFallback: 'blur',
      columns: 'auto, auto',
    }
    const { view, refused } = resolve(element('GlassView', told, label(), label({ col: '1' })))
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      kind: 'stack',
      axis: 'horizontal',
      style: {
        glass: {
          variant: 'clear',
          cornerRadius: 20,
          tint: { red: 0, green: 122, blue: 255, alpha: 1 },
          isInteractive: true,
        },
      },
    })
  })

  it('joins other glass of its container that comes within 16 points, or as many as said', () => {
    const container = (attributes: Record<string, string>) =>
      resolve(element('GlassContainer', attributes, element('GlassView', {}, label())))
    expect(container({}).view).toMatchObject({ kind: 'layers', style: { glassSpacing: 16 } })
    expect(container({ glassSpacing: '0' }).view).toMatchObject({ style: { glassSpacing: 0 } })
    expect(container({ glassSpacing: '201' }).refused).toEqual(['unsupported-glass'])
    expect(container({ glassSpacing: 'wide' }).refused).toEqual(['unsupported-glass'])
  })

  it('has no background and no corners but its own', () => {
    for (const [name, value] of [
      ['backgroundColor', 'white'],
      ['borderRadius', '8'],
    ] as const) {
      expect(resolve(element('GlassView', { [name]: value }, label())).refused).toEqual([
        'unsupported-glass',
      ])
    }
    expect(resolve(element('GlassView', { glassRadius: 'round' }, label())).refused).toEqual([
      'unsupported-glass',
    ])
    expect(resolve(element('GlassView', { glassFallback: 'none' }, label())).refused).toEqual([
      'unsupported-value',
    ])
  })
})

describe('a page', () => {
  const count = state('count', 'integer')
  const add = assign(count, '+=', literal(1, 'integer'))
  const item = (attributes: Record<string, string>) =>
    tapped(element('ActionItem', attributes), add)
  const page = (attributes: Record<string, string>, ...children: Node[]) =>
    resolve(element('Page', attributes, ...children))
  const bar = (attributes: Record<string, string>, ...items: Node[]) =>
    page({}, element('ActionBar', attributes, ...items), label())

  it('is a screen, with what it holds laid out for the whole of it', () => {
    const { view, refused } = page({ backgroundColor: '#f2f2f7' }, label())
    expect(refused).toEqual([])
    expect(view).toEqual({
      kind: 'screen',
      bar: undefined,
      background: { red: 242, green: 242, blue: 247, alpha: 1 },
      content: expect.objectContaining({ kind: 'text', style: { width: 'fill', height: 'fill' } }),
      span,
    })
  })

  it('has the title of its bar, small unless it is told to be large', () => {
    expect(bar({ title: 'Home' }).view).toMatchObject({
      bar: { title: ir.interpolate([ir.text('Home')]), isLarge: false },
    })
    expect(bar({ title: 'Home', iosLargeTitle: 'true' }).view).toMatchObject({
      bar: { isLarge: true },
    })
  })

  it('shows a bar that has a title or an item, unless it says whether the bar is hidden', () => {
    const titled = element('ActionBar', { title: 'Home' })
    const shown = (attributes: Record<string, string>, ...bars: Node[]) =>
      page(attributes, ...bars, label()).view
    expect(shown({}, titled)).toMatchObject({ bar: { items: [] } })
    expect(shown({}, element('ActionBar', {}, item({ text: 'Edit' })))).toMatchObject({
      bar: { items: [{}] },
    })
    expect(shown({}, element('ActionBar'))).toMatchObject({ bar: undefined })
    expect(shown({ actionBarHidden: 'true' }, titled)).toMatchObject({ bar: undefined })
    expect(shown({ actionBarHidden: 'false' })).toMatchObject({
      bar: { title: ir.text(''), items: [] },
    })
  })

  it('puts an item at the left unless it is told to put it at the right', () => {
    const { view, refused } = bar(
      { title: 'Home' },
      item({ text: 'Edit' }),
      item({ text: 'Done', 'ios.position': 'right' }),
    )
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      bar: {
        items: [
          {
            label: ir.interpolate([ir.text('Edit')]),
            icon: undefined,
            placement: 'leading',
            action: [add],
          },
          { label: ir.interpolate([ir.text('Done')]), placement: 'trailing' },
        ],
      },
    })
  })

  it('knows the bar items of UIKit by their numbers, and a symbol by its name', () => {
    const { view, refused } = bar(
      {},
      item({ 'ios.systemIcon': '24' }),
      item({ 'ios.systemIcon': '4', text: 'New entry' }),
      item({ icon: 'sys://square.and.pencil' }),
    )
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      bar: {
        items: [
          { label: undefined, icon: { kind: 'standard', action: 'close' } },
          {
            label: ir.interpolate([ir.text('New entry')]),
            icon: { kind: 'standard', action: 'add' },
          },
          { label: undefined, icon: { kind: 'symbol', name: 'square.and.pencil' } },
        ],
      },
    })
  })

  it('has the items that are under a condition while it holds, and the others while it does not', () => {
    const isEditing = state('isEditing', 'boolean')
    const when: Node = {
      kind: 'when',
      condition: isEditing,
      then: [item({ text: 'Done', 'ios.position': 'right' })],
      else: [item({ 'ios.systemIcon': '4', 'ios.position': 'right' })],
      span,
    }
    const { view, refused } = bar({ title: 'Home' }, item({ 'ios.systemIcon': '24' }), when)
    expect(refused).toEqual([])
    expect(view).toMatchObject({
      bar: {
        items: [
          { kind: 'item', icon: { kind: 'standard', action: 'close' } },
          {
            kind: 'when',
            condition: isEditing,
            then: [{ kind: 'item', label: ir.interpolate([ir.text('Done')]) }],
            else: [{ kind: 'item', icon: { kind: 'standard', action: 'add' } }],
          },
        ],
      },
    })
    const empty: Node = { ...when, then: [label()], else: [] }
    expect(bar({}, empty).refused).toEqual(['unsupported-page'])
  })

  it('refuses an item with nothing to show, a number that is no item and a file for an icon', () => {
    expect(bar({}, item({})).refused).toEqual(['unsupported-page'])
    expect(bar({}, item({ 'ios.systemIcon': '5' })).refused).toEqual(['unsupported-page'])
    expect(bar({}, item({ icon: '~/plus.png' })).refused).toEqual(['unsupported-page'])
    expect(bar({}, element('NavigationButton', { text: 'Back' })).refused).toEqual([
      'unsupported-page',
    ])
  })

  it('holds one element under its bar', () => {
    expect(page({}).refused).toEqual(['unsupported-page'])
    expect(page({}, label(), label()).refused).toEqual(['unexpected-children'])
    expect(page({}, element('ActionBar'), element('ActionBar'), label()).refused).toEqual([
      'unexpected-children',
    ])
  })

  it('is the root of its component, or what the frame that is the root starts with', () => {
    expect(resolve(element('StackLayout', {}, element('Page', {}, label()))).refused).toEqual([
      'unsupported-page',
    ])
    const { view, refused } = resolve(element('Frame', {}, element('Page', {}, label())))
    expect(refused).toEqual([])
    expect(view).toMatchObject({ kind: 'navigation', root: { kind: 'screen' } })
  })

  it('is all a frame holds', () => {
    expect(resolve(element('Frame', {}, label())).refused).toEqual(['unsupported-page'])
    expect(resolve(element('Frame')).refused).toEqual(['unsupported-page'])
    expect(
      resolve(element('Frame', {}, element('Page', {}, label()), element('Page', {}, label())))
        .refused,
    ).toEqual(['unexpected-children'])
    expect(
      resolve(element('StackLayout', {}, element('Frame', {}, element('Page', {}, label()))))
        .refused,
    ).toEqual(['unsupported-page'])
  })
})
