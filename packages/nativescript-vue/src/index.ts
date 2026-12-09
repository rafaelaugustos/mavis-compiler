import { byPosition, IR_VERSION, type Frontend } from '@typewing/ir'
import { changingReads, narrowIntegers, sharedArrays } from '@typewing/typescript'
import { lowerApp, readApp } from './app.js'

export const nativescriptVue: Frontend = {
  name: 'nativescript-vue',
  lower({ root, files }) {
    const units = readApp(root, files)
    const lowered = lowerApp(units)
    const all = lowered.map(({ component }) => component)
    const found = [...sharedArrays(all), ...all.flatMap(changingReads)]
    const diagnostics = units.flatMap((unit) =>
      [...unit.diagnostics, ...found.filter(({ span }) => span.file === unit.file.path)].sort(
        byPosition,
      ),
    )
    const refused = new Set(diagnostics.map(({ span }) => span.file))
    const whole = lowered.flatMap(({ component, isWhole }) =>
      isWhole && !refused.has(component.span.file) ? [component] : [],
    )
    return { module: { version: IR_VERSION, components: narrowIntegers(whole) }, diagnostics }
  },
}
