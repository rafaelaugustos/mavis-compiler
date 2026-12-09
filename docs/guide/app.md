---
title: 'An app that runs'
description: 'build --app writes a Swift package that Xcode opens as an app, or one that runs on a Mac, with no project file to keep.'
---

# An app that runs

`--app <Name>` writes `<Name>.swiftpm` into the `--out` directory: a Swift package that Xcode and Swift Playgrounds open as an app, so there is no project file to write or to keep.

```
Expenses.swiftpm/
  Package.swift          what the app is called and told apart by, for iOS 17
  Sources/
    ExpensesApp.swift    where it starts
    Expenses.swift       a file for each component and each shared interface, as without --app
    ExpenseRow.swift
    Expense.swift
```

```swift
@main
struct ExpensesApp: App {
    var body: some Scene {
        WindowGroup {
            Expenses()
        }
    }
}
```

## What it opens on

The app opens on the component of the first file given to `build`, which takes no props. A `Page` that is the root of that component with no `Frame` around it gets its `NavigationStack` from the app, as a screen gets it from whoever shows it.

## The identifier

`--id` is the bundle identifier. Without it the app is `com.example.<name>`, which is one to try it with and not one to release it under.

## Limits

Every build writes the whole package again, `Package.swift` included, so what is changed there by hand is lost at the next one. The app has no icon and no assets yet.

## Refused

A first file whose component has props, and a component or a shared interface called `<Name>App`, which is what the app is called in Swift.

## On a Mac

`--platform desktop` writes the views for a Mac, and with `--app` a package that runs there:

```sh
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out macos --app Expenses --platform desktop
swift run --package-path macos/Expenses
```

```
Expenses/
  Package.swift          what the app is called, for macOS 14
  Sources/
    ExpensesApp.swift    where it starts, and where it says that it is an app
    Expenses.swift       the same components, written for a Mac
    ExpenseRow.swift
    Expense.swift
```

The views are the ones written for an iPhone, except where a Mac would show something else:

| In the source                  | For an iPhone and an iPad                | For a Mac                                                     |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------------- |
| An `ActionItem`, left or right | `.topBarLeading`, `.topBarTrailing`      | `.navigation`, `.primaryAction`, in the toolbar of the window |
| `iosLargeTitle="true"`         | `.toolbarTitleDisplayMode(.large)`       | nothing: a window has one size of title                       |
| A `Page` with no bar           | `.toolbar(.hidden, for: .navigationBar)` | `.toolbar(.hidden, for: .windowToolbar)`                      |
| `Button`                       | a `Button`                               | with `.buttonStyle(.link)`: a Mac draws a bezel around it     |
| `TextField`                    | a `TextField`                            | with `.textFieldStyle(.plain)`: a Mac draws a border in it    |
| `Switch`                       | a `Toggle`                               | with `.toggleStyle(.switch)`: a Mac draws a checkbox          |

The package is run as it is, with `swift run` or from Xcode. It is not an app to hand to someone: it has no bundle, no icon and no identifier, so `--id` is refused with it. Started from a terminal, its window can open behind the terminal's.
