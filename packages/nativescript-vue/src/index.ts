import { readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import {
  byPosition,
  IR_VERSION,
  type Component,
  type Diagnostic,
  type Frontend,
} from '@typewing/ir'
import { AuthoredFile, recover } from '@typewing/typescript'
import { lowerComponent } from './component.js'

export const nativescriptVue: Frontend = {
  name: 'nativescript-vue',
  lower({ root, files }) {
    const components: Component[] = []
    const diagnostics: Diagnostic[] = []
    for (const path of files) {
      const shown = relative(root, path).split(sep).join('/')
      const file = new AuthoredFile(shown, readFileSync(path, 'utf8'))
      const found: Diagnostic[] = []
      const component = recover(found, () => lowerComponent(file, path, found))
      if (component && found.length === 0) components.push(component)
      diagnostics.push(...found.sort(byPosition))
    }
    return { module: { version: IR_VERSION, components }, diagnostics }
  },
}
