#!/usr/bin/env node
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { describeApp, type CompileOptions } from './compile.js'
import { formatDiagnostic } from './report.js'
import { runner, type Runner } from './run.js'
import { schedule, watchSources } from './watch.js'
import { build, RECORDS, type Written } from './write.js'

const USAGE = `Usage: mavis-compiler build <file.vue | file.tsx | file.dart> ... --out <directory> [--target swiftui|compose] [--platform mobile|desktop]
                      [--app <Name>] [--id <identifier>] [--watch] [--run] [--device <name>]

  --out       where generated source files or an app are written
  --target    swiftui (default) or compose (Android and Compose Desktop)
  --platform  mobile (default) or desktop; selects iOS/macOS or Android/desktop JVM
  --app       generate a runnable project whose root is the first component
  --id        app identifier for local storage, also used as the mobile bundle or application ID
  --watch     build again whenever a source file changes, until Ctrl+C
  --run       build the app with Xcode or Gradle, install it and open it on an iOS simulator or an
              Android device or emulator; with --watch, again on every change
  --device    the simulator, device or emulator to run on, by name or serial; by default the one
              already open, or else the first one, which is started

A build writes only the files whose contents changed. It removes the files its last run wrote that
it no longer generates, as recorded in <out>/${RECORDS}. A build with errors writes nothing.

Build an existing native screen:
  pnpm dlx @rafaelaugusto/mavis-compiler build src/App.vue --app MyApp --out ios

Build it again on every change:
  pnpm dlx @rafaelaugusto/mavis-compiler build src/App.vue --app MyApp --out ios --watch

Open it on a simulator, and again on every change:
  pnpm dlx @rafaelaugusto/mavis-compiler build src/App.vue --app MyApp --out ios --watch --run

Create a new Vue project:
  pnpm create @rafaelaugusto/mavis-compiler my-app --framework vue`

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
    watch: { type: 'boolean', short: 'w' },
    run: { type: 'boolean', short: 'r' },
    device: { type: 'string' },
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
const out = values.out
if (platform !== 'mobile' && platform !== 'desktop') {
  fail(`--platform is mobile or desktop, and not ${platform}`)
}
if (values.id && !values.app) fail('--id is the identifier of an app: give --app its name')
if (values.run && !values.app) fail('--run opens an app: give --app its name')
if (values.run && platform !== 'mobile') {
  fail('--run opens the app on an iOS simulator or an Android device: build for --platform mobile')
}
if (values.device !== undefined && !values.run) fail('--device is where --run opens the app')

function described(name: string): CompileOptions['app'] {
  try {
    return describeApp(name, values.id)
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error))
  }
}

const root = process.cwd()
const options: CompileOptions = {
  root,
  files: files.map((file) => resolve(root, file)),
  app: values.app === undefined ? undefined : described(values.app),
  platform,
  target,
}
const watching = values.watch === true
const opener: Runner | undefined =
  values.run && options.app
    ? runner({
        out: resolve(root, out),
        app: options.app,
        target,
        device: values.device,
        say: (line) => console.log(`${stamp()}${line}`),
      })
    : undefined
let isOpened = false

const stamp = (): string => (watching ? `[${new Date().toTimeString().slice(0, 8)}] ` : '')
const counted = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

function summary(written: Written): string {
  const counts = (['created', 'changed', 'removed', 'unchanged'] as const)
    .filter((kind) => written[kind].length > 0)
    .map((kind) => `${written[kind].length} ${kind}`)
  return counts.length > 0 ? counts.join(', ') : 'no files'
}

async function run(): Promise<boolean> {
  const started = performance.now()
  const { diagnostics, written } = build(options, out)
  const took = `${Math.round(performance.now() - started)} ms`
  for (const diagnostic of diagnostics) console.error(formatDiagnostic(diagnostic))
  if (!written) {
    console.error(`${stamp()}Failed in ${took} with ${counted(diagnostics.length, 'error')}`)
    return false
  }
  for (const kind of ['created', 'changed', 'removed'] as const) {
    for (const path of written[kind]) console.log(`${kind} ${join(out, path)}`)
  }
  console.log(`${stamp()}Built ${out} in ${took}: ${summary(written)}`)
  if (!opener) return true
  const isChanged = written.created.length + written.changed.length + written.removed.length > 0
  if (isOpened && !isChanged) return true
  isOpened = await opener.run()
  return isOpened
}

if (!watching) {
  process.exitCode = (await run()) ? 0 : 1
} else {
  const builds = schedule(run, 100, (error) => {
    console.error(
      `${stamp()}${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
    )
  })
  const watcher = watchSources(root, [out], () => builds.request())
  watcher.on('error', (error) => {
    console.error(`Stopped watching: ${error.message}`)
    process.exit(1)
  })
  const stop = (): void => {
    watcher.close()
    builds.close()
    process.exit(0)
  }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
  await builds.now()
  console.log('Watching for changes. Press Ctrl+C to stop.')
}
