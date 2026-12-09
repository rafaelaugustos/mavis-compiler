import { isInstalled } from '@rafaelaugusto/typewing-typescript'
import ts from 'typescript'

/** `nativescript-vue` hands Vue's own API on to the app. */
const VUE_MODULES = new Set(['nativescript-vue', 'vue'])

/**
 * The module that types `defineProps` and `defineEmits` for a script that imports nothing from
 * Vue: the macros are declared for every file once Vue's types are in the project.
 */
export function installedVue(from: string): string | undefined {
  return [...VUE_MODULES].find((module) => isInstalled(module, from))
}

export function isVueModule(specifier: ts.Expression): specifier is ts.StringLiteral {
  return ts.isStringLiteral(specifier) && VUE_MODULES.has(specifier.text)
}

export function importedFromVue(node: ts.Expression, checker: ts.TypeChecker): string | undefined {
  const specifier = checker.getSymbolAtLocation(node)?.declarations?.[0]
  if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
  if (!isVueModule(specifier.parent.parent.parent.moduleSpecifier)) return undefined
  return (specifier.propertyName ?? specifier.name).text
}
