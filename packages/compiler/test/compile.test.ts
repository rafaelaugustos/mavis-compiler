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
      'Lists.vue:10:5: error: Only the item or its position can be a key for now [unsupported-key]',
    ])
  })
})
