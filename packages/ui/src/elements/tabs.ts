import * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { ElementReader } from './reader.js'
import { SCREEN } from './room.js'
import { isSymbol } from './image.js'
import { isScreenView } from './frame.js'

export function tabs(element: ElementReader): ir.Tabs {
  if (!element.isRoot) element.refuse('unsupported-page', 'Tabs must be the root of a component')
  const selection = element.optionalModel()?.place
  if (selection && ir.controlRead(selection).type.kind !== 'string')
    element.refuse('unsupported-model', 'Bind Tabs to a string tab ID')
  const items: ir.Tabs['items'] = []
  const ids = new Set<string>()
  for (const child of element.nodes()) {
    if (child.kind !== 'element' || child.tag !== 'Tab') {
      element.report({
        code: 'unsupported-page',
        message: 'Tabs takes Tab children',
        span: child.span,
      })
      continue
    }
    const tab = element.part(child)
    const id = tab.written('id')
    const title = tab.string('title')
    const icon = tab.written('icon')
    if (!id?.trim() || ids.has(id))
      tab.refuse('unsupported-page', 'Each Tab needs a unique nonempty literal id')
    if (id) ids.add(id)
    if (icon !== undefined && !isSymbol(icon))
      tab.refuse('unsupported-value', 'Use a Mavis Compiler symbol for the tab icon')
    const [entry, ...rest] = tab.nodes()
    if (
      entry &&
      !rest.length &&
      (isScreenView(entry) || (entry.kind === 'element' && entry.tag === 'Navigation'))
    ) {
      const content = tab.stead(entry, SCREEN, 'tab')
      if (
        id &&
        title &&
        (content?.kind === 'navigation' ||
          content?.kind === 'screen' ||
          content?.kind === 'instance')
      )
        items.push({ id, title, ...(icon && isSymbol(icon) && { icon }), content })
    } else tab.refuse('unsupported-page', 'A Tab holds one Navigation, Screen or screen component')
    tab.finish()
  }
  if (!items.length) element.refuse('unsupported-page', 'Tabs needs at least one Tab')
  return { kind: 'tabs', ...(selection && { selection }), items, span: element.span }
}
