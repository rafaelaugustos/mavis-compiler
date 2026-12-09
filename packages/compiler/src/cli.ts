#!/usr/bin/env node
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { compile, describeApp, type CompileOptions } from './compile.js'
import { formatDiagnostic } from './report.js'

const USAGE = `Usage: typewing build <file.vue | file.tsx | file.dart> ... --out <directory> [--target swiftui|compose] [--platform mobile|desktop]
                      [--app <Name>] [--id <identifier>]

  --out       where generated source files or an app are written
  --target    swiftui (default) or compose (Android and Compose Desktop)
  --platform  mobile (default) or desktop; selects iOS/macOS or Android/desktop JVM
  --app       generate a runnable project whose root is the first component
  --id        app identifier for local storage, also used as the mobile bundle or application ID

Build an existing native screen:
  pnpm dlx @rafaelaugusto/typewing build src/App.vue --app MyApp --out ios

Create a new Vue project:
  pnpm create @rafaelaugusto/typewing my-app --framework vue`

function fail(message: string): never {
  console.error(message)
  process.exit(2)
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    help: { type: 'boolean', short: 'h' },
    out: { type: 'string', short: 'o' },
    app: { type: 'string' },
    id: { type: 'string' },
    platform: { type: 'string' },
    target: { type: 'string' },
  },
})
if (values.help) {
  console.log(USAGE)
  process.exit(0)
}
const [command, ...files] = positionals
const target = values.target ?? 'swiftui'
if (target !== 'swiftui' && target !== 'compose') fail('--target must be swiftui or compose')
const platform = values.platform ?? 'mobile'

if (command !== 'build' || files.length === 0 || !values.out) fail(USAGE)
if (platform !== 'mobile' && platform !== 'desktop') {
  fail(`--platform is mobile or desktop, and not ${platform}`)
}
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
  platform,
  target,
})

for (const diagnostic of result.diagnostics) console.error(formatDiagnostic(diagnostic))
if (result.diagnostics.length > 0) process.exit(1)

for (const file of result.files) {
  const path = join(values.out, file.path)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, file.contents, file.encoding ?? 'utf8')
  if (file.executable) chmodSync(path, 0o755)
  console.log(path)
}
