import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Module } from '@typewing/ir'
import { describe, expect, it } from 'vitest'
import { fixtures } from '../../../test/support/fixtures.js'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { swiftui } from '../src/index.js'

describe.each(fixtures)('$name', (fixture) => {
  const emit = () => {
    const module: Module = JSON.parse(readFileSync(fixture.ir, 'utf8'))
    return swiftui.emit(module)
  }

  it('emits the expected Swift', async () => {
    const { files, diagnostics } = emit()
    expect(diagnostics).toEqual([])
    for (const file of files) {
      await expect(file.contents).toMatchFileSnapshot(
        join(fixture.expected(swiftui.name), file.path),
      )
    }
  })

  it.skipIf(!hasSwift)('emits Swift that type-checks', { timeout: 120_000 }, () => {
    const directory = mkdtempSync(join(tmpdir(), 'typewing-'))
    const paths = emit().files.map((file) => {
      const path = join(directory, file.path)
      writeFileSync(path, file.contents)
      return path
    })
    const swiftc = typecheck(paths)
    rmSync(directory, { recursive: true })
    expect(swiftc.stderr).toBe('')
    expect(swiftc.status).toBe(0)
  })
})
