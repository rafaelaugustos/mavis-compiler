import type { Range } from '@typewing/typescript'
import ts from 'typescript'

/** The function of the virtual module that holds the template's expressions. */
export class TemplateScope {
  /** The script's names as the template sees them. */
  readonly names = new Map<ts.Symbol, string>()
  private readonly body: ts.Block

  constructor(file: ts.SourceFile, checker: ts.TypeChecker) {
    const scope = unwrap(file.statements.at(-1))
    if (!scope || !ts.isArrowFunction(scope) || !ts.isBlock(scope.body)) {
      throw new Error(`${file.fileName} has no template scope`)
    }
    this.body = scope.body
    const [names] = this.body.statements
    if (!names || !ts.isVariableStatement(names)) return
    const pattern = names.declarationList.declarations[0]?.name
    if (!pattern || !ts.isObjectBindingPattern(pattern)) return
    for (const { name } of pattern.elements) {
      const symbol = checker.getSymbolAtLocation(name)
      if (symbol && ts.isIdentifier(name)) this.names.set(symbol, name.text)
    }
  }

  expression(written: Range): ts.Expression | undefined {
    const found = unwrap(this.statementAround(written))
    const exact = found?.getStart() === written.start && found.getEnd() === written.end
    return exact ? found : undefined
  }

  handler(written: Range): ts.Block | undefined {
    const found = unwrap(this.statementAround(written))
    if (!found || !ts.isArrowFunction(found) || !ts.isBlock(found.body)) return undefined
    const inside = found.body.statements.every(
      (statement) => statement.getStart() >= written.start && statement.getEnd() <= written.end,
    )
    return inside ? found.body : undefined
  }

  private statementAround(written: Range): ts.Statement | undefined {
    return this.body.statements.find(
      (statement) => statement.getStart() <= written.start && written.end <= statement.getEnd(),
    )
  }
}

function unwrap(statement: ts.Statement | undefined): ts.Expression | undefined {
  if (!statement || !ts.isExpressionStatement(statement)) return undefined
  const { expression } = statement
  return ts.isParenthesizedExpression(expression) ? expression.expression : undefined
}
