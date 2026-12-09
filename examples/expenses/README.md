# Expenses

What is owed and what is paid, on one screen: a list with a filter, a form that opens from the bar, and two totals on glass.

| File                                             | What it shows                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| [`src/Expenses.vue`](./src/Expenses.vue)         | The screen: its bar, the list, the form and the totals             |
| [`src/ExpenseRow.vue`](./src/ExpenseRow.vue)     | One expense, which is given the object and says when it is pressed |
| [`src/models.ts`](./src/models.ts)               | What an expense is, shared by both                                 |
| [`ios/Expenses.swiftpm`](./ios/Expenses.swiftpm) | What Typewing writes from them: an app that Xcode opens            |

It uses a `Page` with an `ActionBar` whose items change while the form is open, a `ScrollView` under a `GlassView`, `reduce` for the totals, `filter` for what is shown, and `Number()`, `trim()` and `toFixed()` for what is typed and what is read.

## Running it

```sh
open ios/Expenses.swiftpm
```

Xcode opens the package as an app: choose a simulator and run. It needs iOS 17, and shows Liquid Glass from iOS 26.

## Building it again

From the root of the repository, once:

```sh
npm install
npm run build
```

Then here:

```sh
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out ios --app Expenses
```

`ios/` is what that command writes, and the test suite fails when the two differ.
