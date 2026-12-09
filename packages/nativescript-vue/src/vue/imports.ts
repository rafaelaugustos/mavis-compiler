import ts from 'typescript'

/** `nativescript-vue` hands Vue's own API on to the app. */
const VUE_MODULES = new Set(['vue', 'nativescript-vue'])

export function isVueModule(specifier: ts.Expression): specifier is ts.StringLiteral {
  return ts.isStringLiteral(specifier) && VUE_MODULES.has(specifier.text)
}

/** What a name was imported from Vue as, if it was. */
export function importedFromVue(node: ts.Expression, checker: ts.TypeChecker): string | undefined {
  const specifier = checker.getSymbolAtLocation(node)?.declarations?.[0]
  if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
  if (!isVueModule(specifier.parent.parent.parent.moduleSpecifier)) return undefined
  return (specifier.propertyName ?? specifier.name).text
}
