import ts from 'typescript'
import { refuse, type Context } from './lower/context.js'

export const STORAGE_MODULE = '@rafaelaugusto/mavis-compiler/storage'

/** Only the exported intrinsic is special. Local functions with the same name remain ordinary calls. */
export function storedInitial(
  node: ts.Expression,
  c: Context,
): { value: ts.Expression; storageKey?: string } {
  if (!ts.isCallExpression(node)) return { value: node }
  const declaration = c.checker.getSymbolAtLocation(node.expression)?.declarations?.[0]
  if (!declaration || !ts.isImportSpecifier(declaration)) return { value: node }
  const source = declaration.parent.parent.parent.moduleSpecifier
  if (
    !ts.isStringLiteral(source) ||
    source.text !== STORAGE_MODULE ||
    (declaration.propertyName ?? declaration.name).text !== 'stored'
  )
    return { value: node }
  const [key, value] = node.arguments
  if (!key || !ts.isStringLiteral(key) || !key.text.trim() || !value || node.arguments.length !== 2)
    throw refuse(
      c,
      node,
      'invalid-storage',
      'stored needs a nonempty literal key and one default value',
    )
  return { value, storageKey: key.text }
}
