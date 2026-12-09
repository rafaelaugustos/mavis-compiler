---
title: 'The example app'
description: 'Expenses: one screen with a bar, a list, a form and two totals on glass, and the Swift written from it.'
---

# The example app

What is owed and what is paid, on one screen: a list with a filter, a form that opens from the bar, and two totals on glass. It lives in [`examples/expenses`](https://github.com/rafaelaugustos/typewing/tree/main/examples/expenses), with the app that `--app` writes from it kept next to the source.

```sh
open examples/expenses/ios/Expenses.swiftpm
```

Xcode opens the package as an app. It needs iOS 17, and shows Liquid Glass from iOS 26.

## What it uses

| In the source                                                           | Where it is covered                                                                    |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A `Page` with an `ActionBar` whose items change while the form is open  | [Screens and bars](/guide/screens)                                                     |
| A `ScrollView` under a `GlassView`                                      | [Liquid Glass](/guide/glass)                                                           |
| `reduce` for the totals, `filter` for what is shown                     | [Variables and arrays](/guide/variables-and-arrays)                                    |
| `Number()`, `trim()` and `toFixed()` for what is typed and what is read | [Strings and numbers](/guide/strings-and-numbers)                                      |
| An `Expense` shared by two components, one of which is given the object | [Objects and functions](/guide/objects-and-functions), [Components](/guide/components) |
| Scoped styles for the cards, the colors and the spacing                 | [Layout and style](/guide/layout-and-style)                                            |

## The screen

::: code-group

<<< ../../examples/expenses/src/Expenses.vue [Expenses.vue]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/Expenses.swift [Expenses.swift]

:::

## One expense

::: code-group

<<< ../../examples/expenses/src/ExpenseRow.vue [ExpenseRow.vue]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/ExpenseRow.swift [ExpenseRow.swift]

:::

## What an expense is

::: code-group

<<< ../../examples/expenses/src/models.ts [models.ts]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/Expense.swift [Expense.swift]

:::

## The app around them

::: code-group

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/ExpensesApp.swift [ExpensesApp.swift]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Package.swift [Package.swift]

:::

## Building it again

From the root of the repository, after `npm install` and `npm run build`:

```sh
cd examples/expenses
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out ios --app Expenses
```

The files on this page are the ones in the repository, and the test suite fails when what that command writes differs from them.
