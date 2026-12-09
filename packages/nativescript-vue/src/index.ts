import { byPosition, IR_VERSION, type Frontend } from '@rafaelaugusto/typewing-ir'
import {
  changingReads,
  narrowIntegers,
  reached,
  sharedArrays,
} from '@rafaelaugusto/typewing-typescript'
import { lowerApp, readApp } from './app.js'

export const nativescriptVue: Frontend = {
  name: 'nativescript-vue',
  lower({ root, files }) {
    const units = readApp(root, files)
    const { components: lowered, shared } = lowerApp(root, units)
    const all = lowered.map(({ component }) => component)
    const used = reached(shared, all)
    const found = [...sharedArrays(all), ...all.flatMap(changingReads)]
    const diagnostics = [
      ...units.flatMap((unit) =>
        [...unit.diagnostics, ...found.filter(({ span }) => span.file === unit.file.path)].sort(
          byPosition,
        ),
      ),
      ...used.flatMap((model) => model.diagnostics).sort(byPosition),
    ]
    const refused = new Set(diagnostics.map(({ span }) => span.file))
    const components = lowered.flatMap(({ component, isWhole }) =>
      isWhole && !refused.has(component.span.file) ? [component] : [],
    )
    const models = used.flatMap((model) => (model.diagnostics.length > 0 ? [] : [model.model]))
    return {
      module: { version: IR_VERSION, ...narrowIntegers({ models, components }) },
      diagnostics,
    }
  },
}
