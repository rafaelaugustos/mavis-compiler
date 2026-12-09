import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { compile, formatDiagnostic } from '../src/index.js'

const refusals = fileURLToPath(new URL('./refusals/', import.meta.url))

describe.each(fixtures)('$name', (fixture) => {
  it('compiles from source to Swift', () => {
    const { files, diagnostics } = compile({
      root: fixture.root,
      files: fixture.sources('nativescript-vue'),
    })
    expect(diagnostics).toEqual([])
    expect(files.length).toBeGreaterThan(0)
    for (const file of files) {
      expect(file.contents).toBe(readFileSync(join(fixture.expected('swiftui'), file.path), 'utf8'))
    }
  })
})

describe('refusals', () => {
  const refused = (name: string) => {
    const { files, diagnostics } = compile({ root: refusals, files: [join(refusals, name)] })
    expect(files).toEqual([])
    return diagnostics.map(formatDiagnostic)
  }

  it('writes nothing when the backend refuses', () => {
    expect(refused('Fractions.vue')).toEqual([
      'Fractions.vue:8:3: error: A number that may have a fraction cannot be turned into text yet [unsupported-number-text]',
    ])
  })

  it('reports what the target cannot express, where the source says it', () => {
    expect(refused('Lists.vue')).toEqual([
      'Lists.vue:9:5: error: An array cannot be turned into text yet [unsupported-array-text]',
      'Lists.vue:10:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
    ])
  })

  it('refuses the effects and watchers that SwiftUI would not run as Vue does', () => {
    expect(refused('Effects.vue')).toEqual([
      'Effects.vue:18:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]',
      'Effects.vue:21:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]',
      'Effects.vue:25:1: error: An effect that changes what it reads is not supported yet, and this one changes log [unsupported-effect]',
      'Effects.vue:28:1: error: An effect that reads nothing is not supported yet [unsupported-effect]',
      'Effects.vue:31:1: error: What this effect reads cannot be told ahead: it calls rename, which is handed an object [unsupported-effect]',
      'Effects.vue:34:1: error: The previous values of several sources are not supported yet [unsupported-watch]',
    ])
  })

  it('refuses what an array method would do differently in Swift', () => {
    expect(refused('Arrays.vue')).toEqual([
      'Arrays.vue:17:3: error: A number that may have a fraction cannot say where elements are taken out, or how many [unsupported-position]',
      'Arrays.vue:18:3: error: includes on numbers that may have a fraction is not supported yet: it finds NaN, which no comparison does [unsupported-search]',
      'Arrays.vue:25:1: error: What this effect reads cannot be told ahead: it reads an object that it only gets as it runs [unsupported-effect]',
      'Arrays.vue:28:1: error: An effect that changes what it reads is not supported yet, and this one changes picked.done [unsupported-effect]',
    ])
  })

  it('refuses the objects, keys and counts that Swift cannot take', () => {
    expect(refused('Objects.vue')).toEqual([
      'Objects.vue:4:1: error: Text is a type that the generated view itself uses [reserved-name]',
      'Objects.vue:20:5: error: An object cannot be turned into text yet [unsupported-object-text]',
      'Objects.vue:21:5: error: An object cannot be a key: use one of its fields [unsupported-key]',
      'Objects.vue:22:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
      'Objects.vue:23:5: error: Only the item, one of its fields or its position can be a key for now [unsupported-key]',
      'Objects.vue:24:5: error: A number that may have a fraction cannot say how many times to repeat [unsupported-count]',
    ])
  })
})
