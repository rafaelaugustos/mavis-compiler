import type { Range } from '@typewing/typescript'
import ts from 'typescript'

/** A `v-for` as the virtual module's loop: what it goes over and the names it binds. */
export interface Loop {
  source: ts.Expression
  item: ts.Identifier
  index: ts.Identifier | undefined
}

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
    return found && isAt(found, written) ? found : undefined
  }

  handler(written: Range): ts.Block | undefined {
    const found = unwrap(this.statementAround(written))
    if (!found || !ts.isArrowFunction(found) || !ts.isBlock(found.body)) return undefined
    const inside = found.body.statements.every(
      (statement) => statement.getStart() >= written.start && statement.getEnd() <= written.end,
    )
    return inside ? found.body : undefined
  }

  loop(source: Range): Loop | undefined {
    const found = this.statementAround(source)
    if (!found || !ts.isForOfStatement(found) || !ts.isCallExpression(found.expression)) {
      return undefined
    }
    const [over] = found.expression.arguments
    const [declaration] = ts.isVariableDeclarationList(found.initializer)
      ? found.initializer.declarations
      : []
    if (!over || !isAt(over, source) || !declaration) return undefined
    if (!ts.isArrayBindingPattern(declaration.name)) return undefined
    const [item, index] = declaration.name.elements.map((element) =>
      ts.isBindingElement(element) && ts.isIdentifier(element.name) ? element.name : undefined,
    )
    return item && { source: over, item, index }
  }

  /** The statement written for a range, inside however many loops. */
  private statementAround(written: Range): ts.Statement | undefined {
    let { statements } = this.body
    for (;;) {
      const found = statements.find(
        (statement) => statement.getStart() <= written.start && written.end <= statement.getEnd(),
      )
      if (!found || !ts.isForOfStatement(found) || !ts.isBlock(found.statement)) return found
      if (written.start < found.statement.getStart()) return found
      statements = found.statement.statements
    }
  }
}

function isAt(node: ts.Node, range: Range): boolean {
  return node.getStart() === range.start && node.getEnd() === range.end
}

function unwrap(statement: ts.Statement | undefined): ts.Expression | undefined {
  if (!statement || !ts.isExpressionStatement(statement)) return undefined
  const { expression } = statement
  return ts.isParenthesizedExpression(expression) ? expression.expression : undefined
}
