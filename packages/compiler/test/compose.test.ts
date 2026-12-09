import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { compile, describeApp } from '../src/index.js'

const example = fileURLToPath(new URL('../../../examples/expenses/', import.meta.url))
const cases = [
  { platform: 'mobile', directory: 'android', entry: 'TypewingActivity.kt' },
  { platform: 'desktop', directory: 'desktop', entry: 'TypewingMain.kt' },
] as const

it.each(cases)(
  'reproduces the complete $directory project from the Expenses Vue source',
  ({ platform, directory, entry }) => {
    const result = compile({
      root: example,
      files: [join(example, 'src/Expenses.vue')],
      app: describeApp('Expenses'),
      target: 'compose',
      platform,
    })
    expect(result.diagnostics).toEqual([])
    const paths = result.files.map((file) => file.path)
    for (const name of [
      'settings.gradle.kts',
      'build.gradle.kts',
      'gradlew',
      'gradlew.bat',
      'gradle/wrapper/gradle-wrapper.jar',
      'gradle/wrapper/gradle-wrapper.properties',
    ]) {
      expect(paths).toContain('Expenses/' + name)
    }
    for (const name of [
      entry,
      'Expense.kt',
      'Expenses.kt',
      'ExpenseRow.kt',
      'TypewingControls.kt',
      'TypewingNumbers.kt',
    ]) {
      expect(paths).toContain('Expenses/src/main/kotlin/typewing/generated/' + name)
    }
    if (platform === 'mobile') expect(paths).toContain('Expenses/src/main/AndroidManifest.xml')
    for (const file of result.files) {
      const path = join(example, directory, file.path)
      expect(
        readFileSync(path).equals(Buffer.from(file.contents, file.encoding ?? 'utf8')),
        file.path,
      ).toBe(true)
      if (file.executable && process.platform !== 'win32')
        expect(statSync(path).mode & 0o111).toBeTruthy()
    }
  },
)
