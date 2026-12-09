import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Module } from '@typewing/ir'
import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { swiftui } from '../src/index.js'

const hasSwift = spawnSync('xcrun', ['--find', 'swiftc']).status === 0

describe.each(fixtures)('$name', (fixture) => {
  const expected = fixture.expected(swiftui.name)

  it('emits the expected Swift', async () => {
    const module: Module = JSON.parse(readFileSync(fixture.ir, 'utf8'))
    const { files, diagnostics } = swiftui.emit(module)
    expect(diagnostics).toEqual([])
    for (const file of files) {
      await expect(file.contents).toMatchFileSnapshot(join(expected, file.path))
    }
  })

  it.skipIf(!hasSwift)('emits Swift that type-checks', { timeout: 120_000 }, () => {
    const files = readdirSync(expected).map((file) => join(expected, file))
    const swiftc = spawnSync('xcrun', ['swiftc', '-typecheck', '-parse-as-library', ...files], {
      encoding: 'utf8',
    })
    expect(swiftc.stderr).toBe('')
    expect(swiftc.status).toBe(0)
  })
})
