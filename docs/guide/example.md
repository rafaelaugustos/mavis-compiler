---
title: 'The example app'
description: 'Explore the Expenses list, detail and editor screens in Vue, React and Dart and the native projects generated from them.'
---

# The example app

Expenses has a filterable list, an entry form and two totals on glass. Turn on the open-expenses filter, open **Groceries**, choose **Mark as paid** and go back. The filter stays on, Groceries leaves the list, and the outstanding total falls from 131.40 to 49.00. Compare the code for all three languages on the [homepage](/#stage-title) or browse the [native projects and sources](https://github.com/rafaelaugustos/typewing/tree/main/examples/expenses).

From the detail screen, **Edit amount** opens a second destination with its own draft. Save returns the edited amount to the list and detail, while Cancel or Back discards the draft. [How the app declares its screens](/guide/screens#choosing-between-screen-components)

```sh
open examples/expenses/ios/Expenses.swiftpm
```

Xcode opens the package as an app. It needs iOS 17, and shows Liquid Glass from iOS 26.

## Compose Desktop

![Expenses rendered by Compose Desktop](/expenses-compose.png)

The [Compose guide](/guide/compose) includes the Android SDK requirements and Gradle commands.

## What it uses

| In the source                                                           | Where it is covered                                                                    |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A `Screen` with a `Toolbar` whose items change while the form is open   | [Screens and bars](/guide/screens)                                                     |
| A typed path with separate detail and editor screen components          | [Navigation](/guide/screens#choosing-between-screen-components)                        |
| A `Scroll` under a `Glass`                                              | [Liquid Glass](/guide/glass)                                                           |
| `reduce` for the totals, `filter` for what is shown                     | [Variables and arrays](/guide/variables-and-arrays)                                    |
| `Number()`, `trim()` and `toFixed()` for what is typed and what is read | [Strings and numbers](/guide/strings-and-numbers)                                      |
| An `Expense` shared between components using typed props                | [Objects and functions](/guide/objects-and-functions), [Components](/guide/components) |
| Scoped styles for the cards, the colors and the spacing                 | [Layout and style](/guide/layout-and-style)                                            |

## The screen

::: code-group

<<< ../../examples/expenses/src/Expenses.vue [Expenses.vue]

<<< ../../examples/expenses/react/Expenses.tsx [Expenses.tsx]

<<< ../../examples/expenses/dart/expenses.dart [expenses.dart]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/Expenses.swift [Expenses.swift]

<<< ../../examples/expenses/desktop/Expenses/src/main/kotlin/typewing/generated/Expenses.kt [Expenses.kt]

:::

## One expense

::: code-group

<<< ../../examples/expenses/src/ExpenseRow.vue [ExpenseRow.vue]

<<< ../../examples/expenses/react/ExpenseRow.tsx [ExpenseRow.tsx]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/ExpenseRow.swift [ExpenseRow.swift]

<<< ../../examples/expenses/desktop/Expenses/src/main/kotlin/typewing/generated/ExpenseRow.kt [ExpenseRow.kt]

:::

## What an expense is

::: code-group

<<< ../../examples/expenses/src/models.ts [models.ts]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/Expense.swift [Expense.swift]

<<< ../../examples/expenses/desktop/Expenses/src/main/kotlin/typewing/generated/Expense.kt [Expense.kt]

:::

## The app around them

::: code-group

<<< ../../examples/expenses/ios/Expenses.swiftpm/Sources/ExpensesApp.swift [ExpensesApp.swift]

<<< ../../examples/expenses/ios/Expenses.swiftpm/Package.swift [Package.swift]

<<< ../../examples/expenses/android/Expenses/src/main/kotlin/typewing/generated/TypewingActivity.kt [TypewingActivity.kt]

<<< ../../examples/expenses/desktop/Expenses/src/main/kotlin/typewing/generated/TypewingMain.kt [TypewingMain.kt]

:::

## Building it again

The [quick start](/guide/quick-start) regenerates all four checked-in native projects from the same source. The compiler tests compare the Vue output against those files. All three authoring versions run the same desktop interaction test, including adding, paying, filtering and removing an expense.
