import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Platform } from '@rafaelaugusto/typewing-ir'
import { describe, expect, it } from 'vitest'
import {
  hasManifestAPI,
  hasSwift,
  typecheck,
  typecheckManifest,
} from '../../../test/support/swift.js'
import { compile, describeApp } from '../src/index.js'

const example = fileURLToPath(new URL('../../../examples/expenses/', import.meta.url))

/** Where the app for each platform is kept, and the package it is there. */
const KEPT: Record<Platform, { folder: string; app: string }> = {
  mobile: { folder: 'ios', app: 'Expenses.swiftpm' },
  desktop: { folder: 'macos', app: 'Expenses' },
}

describe.each<Platform>(['mobile', 'desktop'])('expenses for %s', (platform) => {
  const { folder, app } = KEPT[platform]
  const build = () =>
    compile({
      root: example,
      files: [join(example, 'src/Expenses.vue')],
      app: describeApp('Expenses'),
      platform,
    })

  /** The app as it is written to a folder, with the paths of its Swift sources and its manifest. */
  const written = () => {
    const directory = mkdtempSync(join(tmpdir(), 'typewing-'))
    const paths = build().files.map((file) => {
      const path = join(directory, file.path)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, file.contents)
      return path
    })
    const isManifest = (path: string) => path.endsWith('Package.swift')
    return {
      directory,
      sources: paths.filter((path) => !isManifest(path)),
      manifest: paths.find(isManifest)!,
    }
  }

  it('builds the app that is kept next to it', async () => {
    const { files, diagnostics } = build()
    expect(diagnostics).toEqual([])
    expect(files.map(({ path }) => path)).toEqual([
      `${app}/Package.swift`,
      `${app}/Sources/ExpensesApp.swift`,
      `${app}/Sources/Expense.swift`,
      `${app}/Sources/ExpenseRoute.swift`,
      `${app}/Sources/Expenses.swift`,
      `${app}/Sources/ExpenseRow.swift`,
      `${app}/Sources/ExpenseDetail.swift`,
      `${app}/Sources/ExpenseEditor.swift`,
    ])
    for (const file of files) {
      await expect(file.contents).toMatchFileSnapshot(join(example, folder, file.path))
    }
  })

  it.skipIf(!hasSwift)('builds sources that type-check as one app', { timeout: 120_000 }, () => {
    const { directory, sources } = written()
    const swiftc = typecheck(sources, platform)
    rmSync(directory, { recursive: true })
    expect(swiftc.stderr).toBe('')
    expect(swiftc.status).toBe(0)
  })

  it.skipIf(!hasManifestAPI)('builds a manifest that Xcode takes', { timeout: 120_000 }, () => {
    const { directory, manifest } = written()
    const swiftc = typecheckManifest(manifest)
    rmSync(directory, { recursive: true })
    expect(swiftc.stderr).toBe('')
    expect(swiftc.status).toBe(0)
  })
})
