import ts from 'typescript'

/** What a function without parameters returns, when returning is all that it does. */
export function getterResult(node: ts.Node | undefined): ts.Expression | undefined {
  if (!node || !(ts.isArrowFunction(node) || ts.isFunctionExpression(node))) return undefined
  if (node.parameters.length > 0) return undefined
  if (!ts.isBlock(node.body)) return node.body
  const [only] = node.body.statements
  const returns = only && node.body.statements.length === 1 && ts.isReturnStatement(only)
  return returns ? only.expression : undefined
}
