import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { compile, type Target } from '../packages/compiler/src/compile.js'
import { nativeExcerpts } from '../docs/.vitepress/theme/home/excerpt-lines.js'

const root = fileURLToPath(new URL('../examples/expenses/', import.meta.url))
const home = fileURLToPath(new URL('../docs/.vitepress/theme/home/generated/', import.meta.url))
const haveDart =
  existsSync(new URL('../.dart_tool/package_config.json', import.meta.url)) &&
  spawnSync('dart', ['--version']).status === 0

for (const [language, entry] of [
  ['react', 'react/Expenses.tsx'],
  ['dart', 'dart/expenses.dart'],
] as const) {
  it.skipIf(language === 'dart' && !haveDart)(
    `shows the native Expenses excerpts compiled from ${language}`,
    { timeout: 120_000 },
    async () => {
      function generated(target: Target, extension: string) {
        const { diagnostics, files } = compile({ root, files: [join(root, entry)], target })
        expect(diagnostics).toEqual([])
        return files.find((file) => file.path === 'Expenses.' + extension)!.contents
      }
      const native = nativeExcerpts(generated('swiftui', 'swift'), generated('compose', 'kt'))
      await expect(JSON.stringify(native, null, 2) + '\n').toMatchFileSnapshot(
        join(home, language + '.json'),
      )
    },
  )
}
