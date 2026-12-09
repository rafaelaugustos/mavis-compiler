import ts from 'typescript'

/** What a name was imported from vue as, if it was. */
export function importedFromVue(node: ts.Expression, checker: ts.TypeChecker): string | undefined {
  const specifier = checker.getSymbolAtLocation(node)?.declarations?.[0]
  if (!specifier || !ts.isImportSpecifier(specifier)) return undefined
  const source = specifier.parent.parent.parent.moduleSpecifier
  if (!ts.isStringLiteral(source) || source.text !== 'vue') return undefined
  return (specifier.propertyName ?? specifier.name).text
}
