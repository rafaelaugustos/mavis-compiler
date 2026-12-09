# Expenses

What is owed and what is paid, on one screen: a list with a filter, a form that opens from the bar, and two totals on glass.

| File                                             | What it shows                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| [`src/Expenses.vue`](./src/Expenses.vue)         | The screen: its bar, the list, the form and the totals             |
| [`src/ExpenseRow.vue`](./src/ExpenseRow.vue)     | One expense, which is given the object and says when it is pressed |
| [`src/models.ts`](./src/models.ts)               | What an expense is, shared by both                                 |
| [`ios/Expenses.swiftpm`](./ios/Expenses.swiftpm) | What Typewing writes from them: an app that Xcode opens            |
| [`macos/Expenses`](./macos/Expenses)             | The same app written for a Mac, which `swift run` runs             |

It uses a `Page` with an `ActionBar` whose items change while the form is open, a `ScrollView` under a `GlassView`, `reduce` for the totals, `filter` for what is shown, and `Number()`, `trim()` and `toFixed()` for what is typed and what is read.

## Running it

```sh
open ios/Expenses.swiftpm
```

Xcode opens the package as an app: choose a simulator and run. It needs iOS 17, and shows Liquid Glass from iOS 26.

On a Mac, with macOS 14 or later:

```sh
swift run --package-path macos/Expenses
```

## Building it again

From the root of the repository, once:

```sh
npm install
npm run build
```

Then here:

```sh
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out ios --app Expenses
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out macos --app Expenses --platform desktop
```

`ios/` and `macos/` are what those commands write, and the test suite fails when they differ.
