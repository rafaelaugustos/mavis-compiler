import { readFileSync } from 'node:fs'
import {
  holdsObjects,
  visitViews,
  byPosition,
  destinationComponents,
  serializationPlan,
  writtenModelFields,
  type Backend,
  type Diagnostic,
  type OutputFile,
} from '@rafaelaugusto/typewing-ir'
import { storageSource } from './emit/storage.js'
import { packaged } from './emit/app.js'
import { component } from './emit/component.js'
import { sharedModel } from './emit/model.js'
import { isCached } from './emit/computed.js'
import type { Whole } from './site.js'

export const swiftui: Backend = {
  name: 'swiftui',
  emit(module, { platform = 'mobile', app, assets } = {}) {
    const storage = serializationPlan(module)
    const diagnostics: Diagnostic[] = [...storage.diagnostics]
    if (storage.enabled) {
      for (const node of [
        ...module.components,
        ...module.models,
        ...module.components.flatMap((c) => c.models),
      ]) {
        if (node.name === 'TypewingStorage')
          diagnostics.push({
            code: 'reserved-name',
            message: 'TypewingStorage is the generated persistence helper',
            span: node.span,
          })
      }
    }
    const whole: Whole = {
      components: new Map(module.components.map((node) => [node.name, node])),
      models: new Map(module.models.map((node) => [node.name, node])),
      diagnostics,
      platform,
      storedModels: storage.models,
      writtenFields: app ? writtenModelFields(module) : undefined,
      assets,
    }
    const pushed = destinationComponents(module)
    const sources: OutputFile[] = [
      ...module.models.map((node) => ({
        path: `Models/${node.name}.swift`,
        contents: sharedModel(node, whole),
      })),
      ...module.components.map((node) => ({
        path: `Views/${node.name}.swift`,
        contents: component(node, whole, pushed.has(node.name)),
      })),
    ]
    const native = new Set<string>()
    if (
      module.components.some(
        (c) =>
          c.computed.some((computed) => isCached(computed, c)) ||
          c.state.some((state) => state.storageKey && holdsObjects(state.type)),
      )
    )
      native.add('TwComputed')
    if (storage.models.size) native.add('TwJSONField')
    if (storage.http) native.add('TwRequest')
    for (const c of module.components)
      visitViews([c.view], {
        view(node) {
          if (
            node.kind === 'pressable' ||
            ('style' in node && node.style.maxWidth !== undefined) ||
            (node.kind === 'input' && (node.focused || node.focus || node.blur))
          )
            native.add('TwInteraction')
          if (node.kind === 'list' && (node.initialAnchor || node.followEnd || node.scrollTo))
            native.add('TwAnchoredList')
          if (node.kind === 'picture') native.add('TwPicture')
          if (node.kind === 'datePicker') native.add('TwCivilDatePicker')
          if (node.kind === 'input' && node.multiline && !node.minLines && !node.maxLines)
            native.add('TwTextArea')
        },
      })
    for (const helper of native) {
      const names =
        helper === 'TwInteraction'
          ? [helper, 'TwPressStyle', 'TwFieldFocus', 'TwMaxWidth']
          : helper === 'TwComputed'
            ? [helper, 'TwSame']
            : helper === 'TwPicture'
              ? [helper, 'TwPictureCache', 'TwDecodedPicture']
              : [helper]
      for (const c of [
        ...module.components,
        ...module.models,
        ...module.components.flatMap((c) => c.models),
      ]) {
        if (names.includes(c.name))
          diagnostics.push({
            code: 'reserved-name',
            message: `${c.name} is a generated native view`,
            span: c.span,
          })
      }
      const contents = readFileSync(
        new URL(`../templates/${helper}.swift`, import.meta.url),
        'utf8',
      )
      sources.push({
        path: `Support/${helper}.swift`,
        contents: contents.replace(
          '/* asset bundle */',
          app && assets?.size ? 'Bundle.module' : 'Bundle.main',
        ),
      })
    }
    for (const asset of new Set(assets?.values())) {
      const path = 'Resources/' + asset.path
      if (!sources.some((f) => f.path === path)) sources.push({ ...asset, path })
    }
    if (storage.enabled)
      sources.push({
        path: 'Support/TypewingStorage.swift',
        contents: storageSource(app?.identifier),
      })
    const root = app && whole.components.get(app.root)
    if (app && !root) throw new Error(`${app.root} is not a component of the module`)
    const files = root ? packaged(app, root, sources, whole) : sources
    return { files: diagnostics.length > 0 ? [] : files, diagnostics: diagnostics.sort(byPosition) }
  },
}
