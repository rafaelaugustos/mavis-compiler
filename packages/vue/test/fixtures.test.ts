import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { vueFrontend } from '../src/index.js'

describe.each(fixtures)('$name', (fixture) => {
  it('lowers to the expected IR', async () => {
    const { module, diagnostics } = vueFrontend.lower({
      root: fixture.root,
      files: fixture.sources(vueFrontend.name, '.vue'),
    })
    expect(diagnostics).toEqual([])
    await expect(JSON.stringify(module, null, 2) + '\n').toMatchFileSnapshot(fixture.ir)
  })
})
