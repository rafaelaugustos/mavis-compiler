import type * as ir from '@rafaelaugusto/mavis-compiler-ir'
import type { Attribute, Element } from '../element.js'
import { PROPERTIES, type Declared } from './declared.js'
import { CODE, COLORS, substitute, type Sheet } from './sheet.js'

const PROPERTY_NAMES = {
  backgroundColor: 'background-color',
  color: 'color',
  tintColor: 'tint-color',
} as const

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
  let dark: Declared = {}
  for (const rule of [...selected(false), ...selected(true)]) {
    if (!rule.onlyDark) declared = { ...declared, ...rule.declared }
    dark = { ...dark, ...(rule.dark ?? rule.declared) }
  }
  const variables = sheet.variables
  for (const attribute of element.attributes) {
    const property = PROPERTIES.find((candidate) => candidate.attribute === attribute.name)
    const value = property && written(attribute)
    if (!property || value === undefined) continue
    const light = variables ? substitute(value.trim(), (name) => variables.light.get(name)) : value
    const darkly = variables
      ? substitute(value.trim(), (name) => variables.dark.get(name) ?? variables.light.get(name))
      : value
    if (light === undefined || darkly === undefined) {
      refuse(
        `${value.trim()} reads a custom property that no :root declares: declare it in the styles of the component, or in the theme of mavis.json`,
        attribute,
      )
      continue
    }
    const found = property.read(light.trim())
    if (found) {
      declared = { ...declared, ...found }
      dark = { ...dark, ...(property.read(darkly.trim()) ?? found) }
    } else refuse(`${attribute.name} takes ${property.takes}`, attribute)
  }
  for (const key of COLORS) {
    const shade = dark[key]
    const color = declared[key]
    if (!shade || JSON.stringify(shade) === JSON.stringify(color)) continue
    if (!color) {
      diagnostics.push({
        code: CODE,
        message: `${element.tag} has a ${PROPERTY_NAMES[key]} only when the system is dark: give it one outside prefers-color-scheme too`,
        span: element.span,
      })
      continue
    }
    const { red, green, blue, alpha } = shade
    declared = { ...declared, [key]: { ...color, dark: { red, green, blue, alpha } } }
  }
  return { declared, read }
}
