import { readFileSync } from 'node:fs'
import type { BarEntry, Expression, Module, View } from '@rafaelaugusto/typewing-ir'
import { compose } from '@rafaelaugusto/typewing-compose'
import { swiftui } from '@rafaelaugusto/typewing-swiftui'
import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { reactFrontend } from '../src/index.js'

const literal = (value?: Expression) => (value?.kind === 'literal' ? value.value : undefined)
function bar(entry: BarEntry): unknown {
  return entry.kind === 'when'
    ? ['when', entry.then.map(bar), entry.else.map(bar)]
    : ['item', literal(entry.label), entry.icon, entry.placement]
}

/** Compare layouts and authored labels independently of each framework's state and event syntax. */
function layout(view: View): unknown {
  switch (view.kind) {
    case 'stack':
      return [view.kind, view.axis, view.spacing, view.style, view.children.map(layout)]
    case 'layers':
      return [view.kind, view.style, view.children.map(layout)]
    case 'scroll':
      return [view.kind, view.axis, view.style, layout(view.content)]
    case 'screen':
      return [
        view.kind,
        view.background,
        view.bar?.isLarge,
        literal(view.bar?.title),
        view.bar?.items.map(bar),
        layout(view.content),
      ]
    case 'navigation':
      return [view.kind, layout(view.root)]
    case 'when':
      return [view.kind, view.then.map(layout), view.else.map(layout)]
    case 'each': {
      const key = view.key
      const identity =
        !key || (key.kind === 'local' && key.name === view.index)
          ? 'position'
          : key.kind === 'member'
            ? key.name
            : key.kind
      return [view.kind, identity, view.children.map(layout)]
    }
    case 'instance':
      return [view.kind, view.component]
    case 'image':
      return [view.kind, view.source, view.style]
    case 'text':
      return [view.kind, literal(view.content), view.alignment, view.wraps, view.style]
    case 'button':
      return [view.kind, literal(view.label), view.style]
    case 'input':
      return [view.kind, literal(view.hint), view.style]
    default:
      return [view.kind, view.style]
  }
}

describe.each(fixtures)('React $name', (fixture) => {
  it('reproduces the Vue layout and emits both native targets', () => {
    const files = fixture.sources('react', '.tsx')
    const { module, diagnostics } = reactFrontend.lower({ root: fixture.root, files })
    expect(diagnostics).toEqual([])
    const reference = JSON.parse(readFileSync(fixture.ir, 'utf8')) as Module
    const layouts = (m: Module) =>
      Object.fromEntries(m.components.map((c) => [c.name, layout(c.view)]))
    expect(layouts(module)).toEqual(layouts(reference))
    for (const backend of [swiftui, compose]) {
      const result = backend.emit(module)
      expect(result.diagnostics).toEqual([])
      for (const component of module.components)
        expect(result.files.some((f) => f.contents.includes(component.span.file))).toBe(true)
    }
  })
})
