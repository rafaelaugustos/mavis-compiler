import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as ui from '../packages/react/src/ui.js'

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
describe('public documentation', () => {
  it('lists every public view in the native component catalog', () => {
    const catalog = read('docs/guide/native-components.md')
    const rows = Array.from(catalog.matchAll(/^\|\s*`([A-Z]\w+)`\s*\|/gm), (match) => match[1])
    expect(rows.sort()).toEqual(
      Object.keys(ui)
        .filter((name) => name !== 'range')
        .sort(),
    )
  })

  it('links storage as a reference and includes each source language', () => {
    expect(read('docs/.vitepress/config.ts')).toContain("link: '/guide/storage'")
    const guide = read('docs/guide/storage.md')
    for (const heading of ['# Storage', '[Vue]', '[React]', '[Dart]', 'stored('])
      expect(guide).toContain(heading)
  })
})
