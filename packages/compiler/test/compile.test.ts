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
  it('writes nothing when the backend refuses', () => {
    const { files, diagnostics } = compile({
      root: refusals,
      files: [join(refusals, 'Fractions.vue')],
    })
    expect(files).toEqual([])
    expect(diagnostics.map(formatDiagnostic)).toEqual([
      'Fractions.vue:8:3: error: A number that may have a fraction cannot be turned into text yet [unsupported-number-text]',
    ])
  })
})
