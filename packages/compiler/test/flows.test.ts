import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { iosFailure, playOnAndroid, screenNodes } from '../src/drive.js'
import { DRIVER_FILES } from '../src/driver.js'
import { readFlow, type Flow } from '../src/flows.js'
import { runner, type Machine, type Ran } from '../src/run.js'

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function written(text: string): { root: string; path: string } {
  const root = mkdtempSync(join(tmpdir(), 'mavis-flows-'))
  made.push(root)
  writeFileSync(join(root, 'flow.json'), text)
  return { root, path: 'flow.json' }
}

const ADD = `{
  "name": "Add an expense",
  "steps": [
    { "tap": "Add" },
    { "type": "Coffee beans", "into": "What was it for?" },
    { "see": "Coffee beans" },
    { "back": true },
    { "open": "shop://item/42" },
    { "absent": "Rent" },
    { "wait": 1 }
  ]
}
`

describe('reading a flow', () => {
  it('takes its steps and where each is written', () => {
    const { root, path } = written(ADD)
    const { flow, diagnostics } = readFlow(path, root)
    expect(diagnostics).toEqual([])
    expect(flow?.steps).toHaveLength(7)
    expect(flow?.lines).toEqual([4, 5, 6, 7, 8, 9, 10])
  })

  it('says each mistake on the line of its step', () => {
    const { root, path } = written(`{
  "name": "Broken",
  "steps": [
    { "tap": "Add" },
    { "press": "Save" },
    { "open": "not a link" }
  ]
}
`)
    const { flow, diagnostics } = readFlow(path, root)
    expect(flow).toBeUndefined()
    expect(
      diagnostics.map(({ span, message }) => `${span.start.line}: ${message.slice(0, 21)}`),
    ).toEqual(['5: A step is one of tap,', '6: A step is one of tap,'])
    expect(readFlow(written('[1]').path, made.at(-1)!).diagnostics[0]?.message).toBe(
      'A flow is { "name": "…", "steps": [ … ] }',
    )
  })
})

const DUMP = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">
<node index="0" text="" content-desc="Add" class="android.view.View" bounds="[900,100][1000,200]" />
<node index="1" text="Rock &amp; roll" content-desc="" class="android.widget.TextView" bounds="[0,300][400,360]" />
<node index="2" text="" hint="What was it for?" class="android.widget.EditText" bounds="[0,400][1080,500]" />
</hierarchy>`

describe('the Android driver', () => {
  it('reads what the screen shows and where', () => {
    expect(
      screenNodes(DUMP).map(({ text, label, hint, bounds }) => [text || label || hint, bounds]),
    ).toEqual([
      ['Add', [900, 100, 1000, 200]],
      ['Rock & roll', [0, 300, 400, 360]],
      ['What was it for?', [0, 400, 1080, 500]],
    ])
  })

  const flow = (steps: Flow['steps']): Flow => ({
    name: 'Flow',
    file: 'flow.json',
    steps,
    lines: steps.map((_, index) => index + 3),
  })

  function device(dumps: string[]) {
    const ran: string[] = []
    return {
      ran,
      device: {
        async adb(...args: string[]): Promise<Ran> {
          ran.push(args.join(' '))
          if (args.join(' ') === 'shell cat /sdcard/mavis-screen.xml')
            return { code: 0, output: dumps.length > 1 ? dumps.shift()! : dumps[0]! }
          return { code: 0, output: '' }
        },
        sleep: async () => {},
        identifier: 'com.example.shop',
        activity: 'com.example.shop/com.example.shop.MainActivity',
      },
    }
  }

  it('starts afresh, taps the middle of a view and types into a field', async () => {
    const { ran, device: phone } = device([DUMP])
    const failed = await playOnAndroid(
      flow([
        { tap: 'Add' },
        { type: "Rock 'n' roll", into: 'What was it for?' },
        { open: 'shop://item/42' },
        { back: true },
      ]),
      phone,
    )
    expect(failed).toBeUndefined()
    const done = ran.filter((line) => !line.includes('mavis-screen'))
    expect(done).toEqual([
      'shell am force-stop com.example.shop',
      'shell pm clear com.example.shop',
      'shell am start -W -n com.example.shop/com.example.shop.MainActivity',
      'shell input tap 950 150',
      'shell input tap 540 450',
      `shell input text 'Rock%s'\\''n'\\''%sroll'`,
      `shell am start -W -a android.intent.action.VIEW -d 'shop://item/42' com.example.shop`,
      'shell input keyevent 4',
    ])
  })

  it('says which step failed and why', async () => {
    const { device: phone } = device([DUMP])
    expect(await playOnAndroid(flow([{ see: 'Add' }, { see: 'Save' }]), phone)).toEqual({
      step: 1,
      message: 'Nothing on the screen shows "Save"',
    })
    expect(await playOnAndroid(flow([{ absent: 'Rock & roll' }]), phone)).toEqual({
      step: 0,
      message: '"Rock & roll" is still on the screen',
    })
  })
})

describe('the iOS driver', () => {
  it('is a UI test that drives the app MAVIS_APP names', () => {
    expect(Object.keys(DRIVER_FILES).sort()).toEqual([
      'App/MavisDriverApp.swift',
      'MavisDriver.xcodeproj/project.pbxproj',
      'MavisDriver.xcodeproj/xcshareddata/xcschemes/MavisDriver.xcscheme',
      'UITests/Flow.swift',
    ])
    expect(DRIVER_FILES['UITests/Flow.swift']).toContain(
      'XCUIApplication(bundleIdentifier: identifier)',
    )
    expect(iosFailure('…failed - MAVIS-FAIL 3 Nothing on the screen shows "Save"\n')).toEqual({
      step: 3,
      message: 'Nothing on the screen shows "Save"',
    })
  })

  it('builds the driver once and plays each flow on the app installed afresh', async () => {
    const listed = JSON.stringify({
      devices: {
        'com.apple.CoreSimulator.SimRuntime.iOS-26-1': [
          { name: 'iPhone 17', udid: 'NEW', state: 'Booted', isAvailable: true },
        ],
      },
    })
    const ran: string[] = []
    const files: string[] = []
    const fake: Machine = {
      async exec(command, args, options) {
        const line = [command, ...args].join(' ')
        const flowGiven = options?.env?.TEST_RUNNER_MAVIS_FLOW
        ran.push(flowGiven && flowGiven !== '[]' ? `${line} with ${flowGiven}` : line)
        if (line.startsWith('xcrun simctl list')) return { code: 0, output: listed }
        if (line.includes('test-without-building') && flowGiven?.includes('Save'))
          return {
            code: 65,
            output: 'error: failed - MAVIS-FAIL 1 Nothing on the screen shows "Save"\n',
          }
        return { code: 0, output: '' }
      },
      start: () => {},
      follow: () => () => {},
      read: () => undefined,
      sleep: async () => {},
      exists: (path) => !path.endsWith('.xcodeproj'),
      write: (path) => files.push(path),
      list: () => [],
      env: {},
      platform: 'darwin',
      home: '/home',
    }
    const said: string[] = []
    const opener = runner(
      {
        out: '/work/ios',
        app: { name: 'Shop', identifier: 'com.example.shop' },
        target: 'swiftui',
        say: (line) => said.push(line),
      },
      fake,
    )
    expect(await opener.run()).toBe(true)
    ran.length = 0
    const passed = await opener.play([
      { name: 'Opens', file: 'flows/open.json', steps: [{ see: 'Shop' }], lines: [3] },
      {
        name: 'Saves',
        file: 'flows/save.json',
        steps: [{ see: 'Shop' }, { tap: 'Save' }],
        lines: [3, 4],
      },
    ])
    expect(passed).toBe(false)
    expect(files).toContain('/work/ios/.build/driver/UITests/Flow.swift')
    expect(
      ran
        .filter((line) => line.startsWith('xcodebuild'))
        .map((line) => line.split(' -derivedDataPath ')[1]),
    ).toEqual([
      '/work/ios/.build/driver/.build -quiet build-for-testing',
      '/work/ios/.build/driver/.build test-without-building -only-testing:MavisDriverUITests/Flow/testFlow with [{"see":"Shop"}]',
      '/work/ios/.build/driver/.build test-without-building -only-testing:MavisDriverUITests/Flow/testFlow with [{"see":"Shop"},{"tap":"Save"}]',
    ])
    expect(ran.filter((line) => line.includes('simctl install'))).toHaveLength(2)
    expect(said.slice(-1)).toEqual([
      'flows/save.json:4: error: Saves, step 2, tap "Save": Nothing on the screen shows "Save"',
    ])
  })
})
