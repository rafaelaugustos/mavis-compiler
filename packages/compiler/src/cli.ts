#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { compile, describeApp, type CompileOptions } from './compile.js'
import { formatDiagnostic } from './report.js'

const USAGE = `Usage: typewing build <file.vue ...> --out <directory> [--app <Name>] [--id <identifier>]

  --out   where the Swift files are written, one for each component
  --app   write an app instead, <Name>.swiftpm, that Xcode opens and runs:
          it opens on the component of the first file
  --id    what tells the app from every other, as in com.example.app`

function fail(message: string): never {
  console.error(message)
  process.exit(2)
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', short: 'o' },
    app: { type: 'string' },
    id: { type: 'string' },
  },
})
const [command, ...files] = positionals

if (command !== 'build' || files.length === 0 || !values.out) fail(USAGE)
if (values.id && !values.app) fail('--id is the identifier of an app: give --app its name')

function described(name: string): CompileOptions['app'] {
  try {
    return describeApp(name, values.id)
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
  }
}

const root = process.cwd()
const result = compile({
  root,
  files: files.map((file) => resolve(root, file)),
  app: values.app === undefined ? undefined : described(values.app),
})

for (const diagnostic of result.diagnostics) console.error(formatDiagnostic(diagnostic))
if (result.diagnostics.length > 0) process.exit(1)

for (const file of result.files) {
  const path = join(values.out, file.path)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, file.contents)
  console.log(path)
}
