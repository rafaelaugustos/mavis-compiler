#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { compile } from './compile.js'
import { formatDiagnostic } from './report.js'

const USAGE = 'Usage: typewing build <file.vue ...> --out <directory>'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string', short: 'o' } },
})
const [command, ...files] = positionals

if (command !== 'build' || files.length === 0 || !values.out) {
  console.error(USAGE)
  process.exit(2)
}

const root = process.cwd()
const result = compile({ root, files: files.map((file) => resolve(root, file)) })

for (const diagnostic of result.diagnostics) console.error(formatDiagnostic(diagnostic))
if (result.diagnostics.length > 0) process.exit(1)

for (const file of result.files) {
  const path = join(values.out, file.path)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, file.contents)
  console.log(path)
}
