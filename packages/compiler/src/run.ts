import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { kotlinPackage } from '@rafaelaugusto/mavis-compiler-compose'
import type { Target } from './compile.js'

export interface Ran {
  code: number
  output: string
}

/** What a run asks of the machine: the commands it runs, and the time it waits. */
export interface Machine {
  exec(
    command: string,
    args: readonly string[],
    options?: { cwd?: string; env?: NodeJS.ProcessEnv },
  ): Promise<Ran>
  /** Starts a program that outlives the run, as an emulator does. */
  start(command: string, args: readonly string[]): void
  sleep(ms: number): Promise<void>
  exists(path: string): boolean
  env: NodeJS.ProcessEnv
  platform: NodeJS.Platform
  home: string
}

export const MACHINE: Machine = {
  exec: (command, args, options = {}) =>
    new Promise((settle) => {
      execFile(
        command,
        [...args],
        { ...options, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
        (error, stdout, stderr) => {
          const code = error ? (typeof error.code === 'number' ? error.code : 1) : 0
          const missing = error && (error as NodeJS.ErrnoException).code === 'ENOENT'
          settle({
            code,
            output: missing ? `${command} was not found` : `${stdout}${stderr}`,
          })
        },
      )
    }),
  start(command, args) {
    spawn(command, [...args], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
  },
  sleep: (ms) => new Promise((wake) => setTimeout(wake, ms)),
  exists: existsSync,
  env: process.env,
  platform: process.platform,
  home: homedir(),
}

export interface RunOptions {
  /** Where the build writes the app. */
  out: string
  app: { name: string; identifier: string }
  target: Target
  /** A simulator by name or identifier, or an Android device by serial or an emulator by name. */
  device?: string
  say(line: string): void
}

/** Builds the native app that a build wrote, installs it and opens it again. */
export interface Runner {
  run(): Promise<boolean>
}

export interface Simulator {
  name: string
  udid: string
  state: string
  isAvailable?: boolean
  runtime: string
}

const version = (runtime: string): number[] =>
  (/iOS-([\d-]+)$/.exec(runtime)?.[1] ?? '0').split('-').map(Number)

const newer = (a: number[], b: number[]): number => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const order = (b[i] ?? 0) - (a[i] ?? 0)
    if (order !== 0) return order
  }
  return 0
}

/** The iOS simulators that `simctl list devices available --json` lists, the newest iOS first. */
export function simulators(listed: string): Simulator[] {
  const { devices } = JSON.parse(listed) as {
    devices: Record<string, Omit<Simulator, 'runtime'>[]>
  }
  return Object.entries(devices)
    .filter(([runtime]) => runtime.includes('.iOS-'))
    .sort(([a], [b]) => newer(version(a), version(b)))
    .flatMap(([runtime, found]) =>
      found
        .filter(({ isAvailable }) => isAvailable !== false)
        .map((device) => ({ ...device, runtime })),
    )
}

/**
 * The simulator to run on: the one asked for by name or identifier, or else the one already open,
 * or else the first iPhone of the newest iOS. A string says why there is none.
 */
export function pickSimulator(found: Simulator[], wanted?: string): Simulator | string {
  if (wanted !== undefined) {
    const asked = wanted.toLowerCase()
    const named =
      found.find(({ udid }) => udid.toLowerCase() === asked) ??
      found.find(({ name }) => name.toLowerCase() === asked)
    if (named) return named
    const names = [...new Set(found.map(({ name }) => name))]
    return `There is no iOS simulator called ${wanted}${names.length ? `: try ${names.join(', ')}` : ''}`
  }
  const chosen =
    found.find(({ state }) => state === 'Booted') ??
    found.find(({ name }) => name.startsWith('iPhone')) ??
    found[0]
  return chosen ?? 'No iOS simulator is installed: add one in Xcode, under Settings, Components'
}

/** The serials of the Android devices and emulators that `adb devices` lists as ready. */
export function androidDevices(listed: string): string[] {
  return listed
    .split('\n')
    .slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter(([serial, state]) => serial && state === 'device')
    .map(([serial]) => serial!)
}

export type AndroidChoice = { serial: string } | { emulator: string }

/**
 * The device to run on: the one asked for by serial, or an emulator asked for by name, or else
 * the first device connected, or else the first emulator, which is started. A string says why
 * there is none.
 */
export function pickAndroid(
  serials: string[],
  emulators: string[],
  wanted?: string,
): AndroidChoice | string {
  if (wanted !== undefined) {
    if (serials.includes(wanted)) return { serial: wanted }
    if (emulators.includes(wanted)) return { emulator: wanted }
    const known = [...serials, ...emulators]
    return `There is no Android device or emulator called ${wanted}${known.length ? `: try ${known.join(', ')}` : ''}`
  }
  const [serial] = serials
  if (serial) return { serial }
  const [emulator] = emulators
  if (emulator) return { emulator }
  return 'No Android device is connected and no emulator is set up: create one in the Device Manager of Android Studio'
}

/** The lines of a failed build that say what failed, or its end when none does. */
export function failure(output: string): string {
  const lines = output.split('\n').map((line) => line.trimEnd())
  const errors = lines.filter((line) => /\berror\b[:]|^e: |FAILURE:|What went wrong/.test(line))
  const shown =
    errors.length > 0 ? [...new Set(errors)].slice(0, 20) : lines.filter(Boolean).slice(-20)
  return shown.join('\n')
}

const seconds = (started: number): string =>
  `${((performance.now() - started) / 1000).toFixed(1)} s`

export function runner(options: RunOptions, machine: Machine = MACHINE): Runner {
  return options.target === 'swiftui' ? onSimulator(options, machine) : onAndroid(options, machine)
}

function onSimulator({ out, app, device, say }: RunOptions, machine: Machine): Runner {
  const project = resolve(out, `${app.name}.swiftpm`)
  const derived = resolve(out, '.build', 'xcode')
  const built = join(derived, 'Build', 'Products', 'Debug-iphonesimulator', `${app.name}.app`)
  const xcrun = (...args: string[]) => machine.exec('xcrun', args)
  return {
    async run() {
      if (machine.platform !== 'darwin') {
        say('An iOS simulator runs on a Mac')
        return false
      }
      const started = performance.now()
      const listed = await xcrun('simctl', 'list', 'devices', 'available', '--json')
      if (listed.code !== 0) {
        say(`Could not list the iOS simulators, as Xcode is needed:\n${failure(listed.output)}`)
        return false
      }
      const chosen = pickSimulator(simulators(listed.output), device)
      if (typeof chosen === 'string') {
        say(chosen)
        return false
      }
      if (chosen.state !== 'Booted') {
        say(`Starting ${chosen.name}…`)
        const booted = await xcrun('simctl', 'bootstatus', chosen.udid, '-b')
        if (booted.code !== 0) {
          say(`${chosen.name} did not start:\n${failure(booted.output)}`)
          return false
        }
      }
      await machine.exec('open', ['-a', 'Simulator', '--args', '-CurrentDeviceUDID', chosen.udid])
      say(`Building ${app.name} for ${chosen.name}…`)
      const compiled = await machine.exec(
        'xcodebuild',
        [
          '-scheme',
          app.name,
          '-destination',
          `platform=iOS Simulator,id=${chosen.udid}`,
          '-derivedDataPath',
          derived,
          '-quiet',
          'build',
        ],
        { cwd: project },
      )
      if (compiled.code !== 0) {
        say(`Xcode could not build ${app.name}:\n${failure(compiled.output)}`)
        return false
      }
      const installed = await xcrun('simctl', 'install', chosen.udid, built)
      if (installed.code !== 0) {
        say(`${app.name} could not be installed on ${chosen.name}:\n${failure(installed.output)}`)
        return false
      }
      const opened = await xcrun(
        'simctl',
        'launch',
        '--terminate-running-process',
        chosen.udid,
        app.identifier,
      )
      if (opened.code !== 0) {
        say(`${app.name} could not be opened on ${chosen.name}:\n${failure(opened.output)}`)
        return false
      }
      say(`Opened ${app.name} on ${chosen.name} in ${seconds(started)}`)
      return true
    },
  }
}

/** Where the Android SDK is: as the environment says, or where Android Studio puts it. */
function androidHome(machine: Machine): string | undefined {
  const given = machine.env.ANDROID_HOME ?? machine.env.ANDROID_SDK_ROOT
  if (given) return given
  const usual =
    machine.platform === 'darwin'
      ? join(machine.home, 'Library', 'Android', 'sdk')
      : machine.platform === 'win32'
        ? join(machine.env.LOCALAPPDATA ?? join(machine.home, 'AppData', 'Local'), 'Android', 'Sdk')
        : join(machine.home, 'Android', 'Sdk')
  return machine.exists(usual) ? usual : undefined
}

function onAndroid({ out, app, device, say }: RunOptions, machine: Machine): Runner {
  const project = resolve(out, app.name)
  const home = androidHome(machine)
  const windows = machine.platform === 'win32'
  const tool = (folder: string, name: string) =>
    home ? join(home, folder, windows ? `${name}.exe` : name) : name
  const adb = (...args: string[]) => machine.exec(tool('platform-tools', 'adb'), args)
  const env = { ...machine.env, ...(home && { ANDROID_HOME: home }) }
  const activity = `${app.identifier}/${kotlinPackage(app.identifier)}.MainActivity`

  /** Starts an emulator and waits until Android has started on it. */
  async function boot(emulator: string): Promise<string | undefined> {
    const before = new Set(androidDevices((await adb('devices')).output))
    say(`Starting ${emulator}…`)
    machine.start(tool('emulator', 'emulator'), ['-avd', emulator])
    for (let waited = 0; waited < 600; waited++) {
      await machine.sleep(1000)
      const serial = androidDevices((await adb('devices')).output).find(
        (found) => !before.has(found) && found.startsWith('emulator-'),
      )
      if (!serial) continue
      const started = await adb('-s', serial, 'shell', 'getprop', 'sys.boot_completed')
      if (started.output.trim() === '1') return serial
    }
    return undefined
  }

  return {
    async run() {
      const started = performance.now()
      const listed = await adb('devices')
      if (listed.code !== 0) {
        say(
          `Could not list the Android devices, as the Android SDK is needed:\n${failure(listed.output)}`,
        )
        return false
      }
      const emulators = await machine.exec(tool('emulator', 'emulator'), ['-list-avds'])
      const named =
        emulators.code === 0 ? emulators.output.split('\n').map((line) => line.trim()) : []
      const chosen = pickAndroid(
        androidDevices(listed.output),
        named.filter((line) => /^[\w.-]+$/.test(line)),
        device,
      )
      if (typeof chosen === 'string') {
        say(chosen)
        return false
      }
      const serial = 'serial' in chosen ? chosen.serial : await boot(chosen.emulator)
      if (!serial) {
        say(`${'emulator' in chosen ? chosen.emulator : 'The emulator'} did not start in time`)
        return false
      }
      say(`Building ${app.name} for ${serial}…`)
      const gradle = windows
        ? machine.exec('cmd.exe', ['/d', '/s', '/c', 'gradlew.bat', 'installDebug', '-q'], {
            cwd: project,
            env: { ...env, ANDROID_SERIAL: serial },
          })
        : machine.exec('./gradlew', ['installDebug', '-q'], {
            cwd: project,
            env: { ...env, ANDROID_SERIAL: serial },
          })
      const installed = await gradle
      if (installed.code !== 0) {
        say(`Gradle could not build ${app.name}:\n${failure(installed.output)}`)
        return false
      }
      const opened = await adb('-s', serial, 'shell', 'am', 'start', '-S', '-W', '-n', activity)
      if (opened.code !== 0 || /Error:/.test(opened.output)) {
        say(`${app.name} could not be opened on ${serial}:\n${failure(opened.output)}`)
        return false
      }
      say(`Opened ${app.name} on ${serial} in ${seconds(started)}`)
      return true
    },
  }
}
