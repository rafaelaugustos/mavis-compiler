import type { Ran } from './run.js'
import type { Flow, Step } from './flows.js'

/** A view on an Android screen, as uiautomator reads it out. */
export interface ScreenNode {
  text: string
  label: string
  hint: string
  bounds: [left: number, top: number, right: number, bottom: number]
}

const ENTITIES: Record<string, string> = {
  '&quot;': '"',
  '&apos;': "'",
  '&lt;': '<',
  '&gt;': '>',
  '&#10;': '\n',
  '&amp;': '&',
}

const unescaped = (text: string) =>
  text.replace(/&(quot|apos|lt|gt|#10|amp);/g, (entity) => ENTITIES[entity] ?? entity)

/** The views of a uiautomator dump, with what they show and where they are. */
export function screenNodes(dump: string): ScreenNode[] {
  return Array.from(dump.matchAll(/<node\b([^>]*?)\/?>/g), ([, attributes]) => {
    const read = (name: string) =>
      unescaped(new RegExp(`\\b${name}="([^"]*)"`).exec(attributes!)?.[1] ?? '')
    const bounds = /\[(\d+),(\d+)\]\[(\d+),(\d+)\]/.exec(read('bounds'))
    return {
      text: read('text'),
      label: read('content-desc'),
      hint: read('hint'),
      bounds: (bounds ? bounds.slice(1).map(Number) : [0, 0, 0, 0]) as ScreenNode['bounds'],
    }
  })
}

const shows = (node: ScreenNode, wanted: string) =>
  node.text === wanted || node.label === wanted || node.hint === wanted

/** Quoted for the shell of the device, which runs what adb shell is given as one line. */
const quoted = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`

export interface AndroidDevice {
  adb(...args: string[]): Promise<Ran>
  sleep(ms: number): Promise<void>
  identifier: string
  activity: string
}

/** Plays a flow on the app installed afresh: what failed, or undefined once every step passed. */
export async function playOnAndroid(
  flow: Flow,
  device: AndroidDevice,
): Promise<{ step: number; message: string } | undefined> {
  const shell = (...args: string[]) => device.adb('shell', ...args)
  await shell('am', 'force-stop', device.identifier)
  await shell('pm', 'clear', device.identifier)
  const opened = await shell('am', 'start', '-W', '-n', device.activity)
  if (opened.code !== 0 || /Error:/.test(opened.output))
    return { step: 0, message: `The app could not be opened: ${opened.output.trim()}` }
  const screen = async () => {
    await shell('uiautomator', 'dump', '/sdcard/mavis-screen.xml')
    return screenNodes((await shell('cat', '/sdcard/mavis-screen.xml')).output)
  }
  const find = async (wanted: string): Promise<ScreenNode | undefined> => {
    for (let tries = 0; tries < 20; tries++) {
      const found = (await screen()).find((node) => shows(node, wanted))
      if (found) return found
      await device.sleep(500)
    }
    return undefined
  }
  const tap = ({ bounds: [left, top, right, bottom] }: ScreenNode) =>
    shell(
      'input',
      'tap',
      String(Math.round((left + right) / 2)),
      String(Math.round((top + bottom) / 2)),
    )
  const play = async (step: Step): Promise<string | undefined> => {
    if ('tap' in step) {
      const found = await find(step.tap)
      if (!found) return `Nothing on the screen shows "${step.tap}"`
      await tap(found)
    } else if ('see' in step) {
      if (!(await find(step.see))) return `Nothing on the screen shows "${step.see}"`
    } else if ('absent' in step) {
      for (let tries = 0; ; tries++) {
        if (!(await screen()).some((node) => shows(node, step.absent))) break
        if (tries === 10) return `"${step.absent}" is still on the screen`
        await device.sleep(500)
      }
    } else if ('type' in step) {
      const field = await find(step.into)
      if (!field) return `No field shows "${step.into}"`
      await tap(field)
      await device.sleep(300)
      const typed = await shell('input', 'text', quoted(step.type.replace(/ /g, '%s')))
      if (typed.code !== 0) return `"${step.type}" could not be typed: ${typed.output.trim()}`
    } else if ('back' in step) {
      await shell('input', 'keyevent', '4')
    } else if ('open' in step) {
      const sent = await shell(
        'am',
        'start',
        '-W',
        '-a',
        'android.intent.action.VIEW',
        '-d',
        quoted(step.open),
        device.identifier,
      )
      if (sent.code !== 0 || /Error:/.test(sent.output))
        return `${step.open} did not open the app: ${sent.output.trim()}`
    } else {
      await device.sleep(step.wait * 1000)
    }
    await device.sleep(400)
    return undefined
  }
  for (const [index, step] of flow.steps.entries()) {
    const message = await play(step)
    if (message) return { step: index, message }
  }
  return undefined
}

/** Where a failed step of the iOS driver is said in the output of xcodebuild. */
export function iosFailure(output: string): { step: number; message: string } | undefined {
  const found = /MAVIS-FAIL (\d+) ([^\n]*)/.exec(output)
  return found ? { step: Number(found[1]), message: found[2]!.trim() } : undefined
}
