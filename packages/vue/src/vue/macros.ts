import ts from 'typescript'

const MACROS = ['defineProps', 'defineEmits', 'defineModel', 'withDefaults'] as const

export interface Macro {
  macro: (typeof MACROS)[number]
  call: ts.CallExpression
  /** What the statement keeps the result under, when it keeps it. */
  name: ts.BindingName | undefined
}

/**
 * The compiler macros that a statement at the top of a script calls. Vue knows them by their
 * names alone, wherever the script says they come from.
 */
export function macros(statement: ts.Statement): Macro[] {
  const called = (value: ts.Expression | undefined, name?: ts.BindingName): Macro[] => {
    if (!value || !ts.isCallExpression(value) || !ts.isIdentifier(value.expression)) return []
    const { text } = value.expression
    const macro = MACROS.find((candidate) => candidate === text)
    return macro ? [{ macro, call: value, name }] : []
  }
  if (ts.isExpressionStatement(statement)) return called(statement.expression)
  if (!ts.isVariableStatement(statement)) return []
  return statement.declarationList.declarations.flatMap((declaration) =>
    called(declaration.initializer, declaration.name),
  )
}
