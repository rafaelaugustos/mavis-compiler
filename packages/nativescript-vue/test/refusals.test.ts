import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { nativescriptVue } from '../src/index.js'

const directory = fileURLToPath(new URL('./refusals/', import.meta.url))
const cases = readdirSync(directory).filter((name) => name.endsWith('.vue'))

it.each(cases)('refuses %s', async (name) => {
  const { module, diagnostics } = nativescriptVue.lower({
    root: directory,
    files: [join(directory, name)],
  })
  expect(module.components.map(({ span }) => span.file)).not.toContain(name)
  const report = diagnostics.map(({ span, code, message }) => {
    const file = span.file === name ? '' : `${span.file}:`
    return `${file}${span.start.line}:${span.start.column} ${code}: ${message}`
  })
  await expect(report.join('\n') + '\n').toMatchFileSnapshot(
    join(directory, name.replace(/\.vue$/, '.txt')),
  )
})
