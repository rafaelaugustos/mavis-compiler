import ts from 'typescript'

/** What a Vue template's scope is destructured from, in the module that types it. */
const TEMPLATE_SCOPE = '__mavis'

/**
 * The symbol of a name as the script knows it: what it imports, and not the name that a Vue
 * template's scope gives to it, so that a template reads what the script reads.
 */
export function scriptSymbol(node: ts.Node, checker: ts.TypeChecker): ts.Symbol | undefined {
  const symbol = checker.getSymbolAtLocation(node)
  const scoped = symbol?.valueDeclaration
  if (!scoped || !ts.isBindingElement(scoped) || !ts.isIdentifier(scoped.name)) return symbol
  const holder = scoped.parent.parent
  const isScope =
    ts.isVariableDeclaration(holder) &&
    holder.initializer !== undefined &&
    ts.isIdentifier(holder.initializer) &&
    holder.initializer.text === TEMPLATE_SCOPE
  if (!isScope) return symbol
  const name = scoped.name.text
  for (const statement of scoped.getSourceFile().statements) {
    const named = ts.isImportDeclaration(statement) && statement.importClause?.namedBindings
    if (!named || !ts.isNamedImports(named)) continue
    const element = named.elements.find((each) => each.name.text === name)
    if (element) return checker.getSymbolAtLocation(element.name) ?? symbol
  }
  return symbol
}

/** The symbol of what a name stands for where it is declared, through imports. */
export function declaredSymbol(node: ts.Node, checker: ts.TypeChecker): ts.Symbol | undefined {
  const symbol = scriptSymbol(node, checker)
  return symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
}
