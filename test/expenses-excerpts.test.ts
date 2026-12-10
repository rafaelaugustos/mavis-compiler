import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { compile, type Target } from '../packages/compiler/src/compile.js'
import { nativeExcerpts } from '../docs/.vitepress/theme/home/excerpt-lines.js'
import { hasDart } from './support/dart.js'

const root = fileURLToPath(new URL('../examples/expenses/', import.meta.url))
const home = fileURLToPath(new URL('../docs/.vitepress/theme/home/generated/', import.meta.url))

for (const [language, entry] of [
  ['react', 'react/Expenses.tsx'],
  ['dart', 'dart/expenses.dart'],
] as const) {
  it.skipIf(language === 'dart' && !hasDart)(
    `shows the native Expenses excerpts compiled from ${language}`,
    { timeout: 120_000 },
    async () => {
      function generated(target: Target, extension: string) {
        const { diagnostics, files } = compile({ root, files: [join(root, entry)], target })
        expect(diagnostics).toEqual([])
        const folder = extension === 'swift' ? 'Views' : 'ui'
        return files.find((file) => file.path === `${folder}/Expenses.${extension}`)!.contents
      }
      const native = nativeExcerpts(generated('swiftui', 'swift'), generated('compose', 'kt'))
      await expect(JSON.stringify(native, null, 2) + '\n').toMatchFileSnapshot(
        join(home, language + '.json'),
      )
    },
  )
}
