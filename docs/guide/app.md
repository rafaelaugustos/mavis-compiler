---
title: 'An app that runs'
description: 'build --app writes a Swift package that Xcode opens as an app, with no project file to keep.'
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
