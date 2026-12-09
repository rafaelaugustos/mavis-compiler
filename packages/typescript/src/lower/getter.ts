import ts from 'typescript'

export type InlineFunction = ts.ArrowFunction | ts.FunctionExpression

/** A function written where it is used, which runs at once and all the way through. */
export function inlineFunction(node: ts.Node | undefined): InlineFunction | undefined {
  if (!node || !(ts.isArrowFunction(node) || ts.isFunctionExpression(node))) return undefined
  const isAsync = node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)
  return isAsync || node.asteriskToken ? undefined : node
}

/** What a function returns, when returning is all that it does. */
export function soleResult(node: InlineFunction): ts.Expression | undefined {
  if (!ts.isBlock(node.body)) return node.body
  const [only] = node.body.statements
  const returns = only && node.body.statements.length === 1 && ts.isReturnStatement(only)
  return returns ? only.expression : undefined
}

/** What a function without parameters returns, when returning is all that it does. */
export function getterResult(node: ts.Node | undefined): ts.Expression | undefined {
  const written = inlineFunction(node)
  return written && written.parameters.length === 0 ? soleResult(written) : undefined
}
