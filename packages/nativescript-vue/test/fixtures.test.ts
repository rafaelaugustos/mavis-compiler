import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { nativescriptVue } from '../src/index.js'

describe.each(fixtures)('$name', (fixture) => {
  it('lowers to the expected IR', async () => {
    const { module, diagnostics } = nativescriptVue.lower({
      root: fixture.root,
      files: fixture.sources(nativescriptVue.name, '.vue'),
    })
    expect(diagnostics).toEqual([])
    await expect(JSON.stringify(module, null, 2) + '\n').toMatchFileSnapshot(fixture.ir)
  })
})
