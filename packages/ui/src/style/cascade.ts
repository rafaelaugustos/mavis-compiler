import type * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { Attribute, Element } from '../element.js'
import { PROPERTIES, type Declared } from './declared.js'
import { CODE, type Sheet } from './sheet.js'

export interface Cascaded {
  declared: Declared
  /** The attributes that were styles, which the element has nothing more to do with. */
  read: Attribute[]
}

/**
 * The styles of an element: the rules for its tag, then the rules for its classes, then its own
 * attributes, each over the ones before it.
 */
export function cascade(element: Element, sheet: Sheet, diagnostics: ir.Diagnostic[]): Cascaded {
  const read: Attribute[] = []
  const refuse = (message: string, { span }: Attribute) => {
    diagnostics.push({ code: CODE, message, span })
  }
  const written = (attribute: Attribute): string | undefined => {
    read.push(attribute)
    const { value } = attribute
    if (value.kind === 'literal' && typeof value.value !== 'boolean') return String(value.value)
    refuse(
      `${attribute.name} has to be written out for now: a style that changes is not supported yet`,
      attribute,
    )
    return undefined
  }

  const named = element.attributes.find(({ name }) => name === 'class')
  const classes = (named && written(named)?.split(/\s+/).filter(Boolean)) ?? []
  for (const name of classes) {
    if (named && !sheet.rules.some(({ selector }) => selector === `.${name}`)) {
      refuse(
        `There is no .${name} in the styles of this component, and the styles of other files are not read yet`,
        named,
      )
    }
  }
  const selected = (isClass: boolean) =>
    sheet.rules.filter(({ selector }) =>
      isClass
        ? classes.includes(selector.slice(1)) && selector.startsWith('.')
        : selector === element.tag,
    )
  let declared: Declared = {}
  for (const rule of [...selected(false), ...selected(true)]) {
    declared = { ...declared, ...rule.declared }
  }
  for (const attribute of element.attributes) {
    const property = PROPERTIES.find((candidate) => candidate.attribute === attribute.name)
    const value = property && written(attribute)
    if (!property || value === undefined) continue
    const found = property.read(value.trim())
    if (found) declared = { ...declared, ...found }
    else refuse(`${attribute.name} takes ${property.takes}`, attribute)
  }
  return { declared, read }
}
