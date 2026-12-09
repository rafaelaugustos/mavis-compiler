import type * as ir from '@typewing/ir'

type Integers = ReadonlySet<string>

/**
 * JavaScript has one number type. A state is held as an integer when every value it is given is
 * one, and as a double otherwise.
 */
export function narrowIntegers(component: ir.Component): ir.Component {
  const integers = integerStates(component)
  const statements = (body: ir.Statement[]) => body.map((statement) => narrow(statement, integers))
  return {
    ...component,
    state: component.state.map((state) =>
      integers.has(state.name)
        ? { ...state, type: { kind: 'integer' }, initial: asInteger(state.initial) }
        : { ...state, initial: fit(state.initial, state.type, integers) },
    ),
    functions: component.functions.map((declaration) => ({
      ...declaration,
      body: statements(declaration.body),
    })),
    view: narrowView(component.view, integers, statements),
  }
}

function integerStates(component: ir.Component): Integers {
  const writes = [
    ...component.functions.flatMap((declaration) => declaration.body),
    ...actions(component.view),
  ].filter((statement) => statement.kind === 'assign')
  const integers = new Set(
    component.state.filter((state) => state.type.kind === 'double').map((state) => state.name),
  )
  for (let settled = false; !settled;) {
    settled = true
    for (const state of component.state) {
      if (!integers.has(state.name)) continue
      const stays =
        isIntegral(state.initial, integers) &&
        writes
          .filter((write) => write.target.name === state.name)
          .every((write) => write.operator !== '/=' && isIntegral(write.value, integers))
      if (stays) continue
      integers.delete(state.name)
      settled = false
    }
  }
  return integers
}

function actions(view: ir.View): ir.Statement[] {
  switch (view.kind) {
    case 'stack':
      return view.children.flatMap(actions)
    case 'button':
      return view.action
    case 'text':
      return []
  }
}

function isIntegral(expression: ir.Expression, integers: Integers): boolean {
  switch (expression.kind) {
    case 'literal':
      return typeof expression.value === 'number' && Number.isSafeInteger(expression.value)
    case 'state':
      return integers.has(expression.name)
    case 'binary':
      return (
        expression.operator !== '/' &&
        isIntegral(expression.left, integers) &&
        isIntegral(expression.right, integers)
      )
    case 'interpolation':
    case 'convert':
      return false
  }
}

function asInteger(expression: ir.Expression): ir.Expression {
  const type: ir.Type = { kind: 'integer' }
  switch (expression.kind) {
    case 'literal':
    case 'state':
      return { ...expression, type }
    case 'binary':
      return {
        ...expression,
        left: asInteger(expression.left),
        right: asInteger(expression.right),
        type,
      }
    case 'interpolation':
    case 'convert':
      return expression
  }
}

function asDouble(expression: ir.Expression, integers: Integers): ir.Expression {
  if (!isIntegral(expression, integers)) return retype(expression, integers)
  if (expression.kind === 'literal') return expression
  return { kind: 'convert', value: asInteger(expression), type: { kind: 'double' } }
}

function fit(expression: ir.Expression, slot: ir.Type, integers: Integers): ir.Expression {
  return slot.kind === 'double' ? asDouble(expression, integers) : retype(expression, integers)
}

function retype(expression: ir.Expression, integers: Integers): ir.Expression {
  if (isIntegral(expression, integers)) return asInteger(expression)
  switch (expression.kind) {
    case 'literal':
    case 'state':
      return expression
    case 'binary':
      return {
        ...expression,
        left: asDouble(expression.left, integers),
        right: asDouble(expression.right, integers),
      }
    case 'interpolation':
      return { ...expression, parts: expression.parts.map((part) => retype(part, integers)) }
    case 'convert':
      return { ...expression, value: retype(expression.value, integers) }
  }
}

function narrow(statement: ir.Statement, integers: Integers): ir.Statement {
  if (statement.kind !== 'assign') return statement
  if (integers.has(statement.target.name)) {
    return {
      ...statement,
      target: { ...statement.target, type: { kind: 'integer' } },
      value: asInteger(statement.value),
    }
  }
  return { ...statement, value: fit(statement.value, statement.target.type, integers) }
}

function narrowView(
  view: ir.View,
  integers: Integers,
  statements: (body: ir.Statement[]) => ir.Statement[],
): ir.View {
  switch (view.kind) {
    case 'stack':
      return {
        ...view,
        children: view.children.map((child) => narrowView(child, integers, statements)),
      }
    case 'text':
      return { ...view, content: retype(view.content, integers) }
    case 'button':
      return {
        ...view,
        label: retype(view.label, integers),
        action: statements(view.action),
      }
  }
}
