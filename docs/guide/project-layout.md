---
title: 'Project layout'
description: 'Where Mavis Compiler writes each generated file: Apple’s folders for a SwiftUI app package, and Google’s app architecture layers for Compose.'
---

# Project layout

Mavis Compiler writes generated code in each platform’s usual folders. A SwiftUI project follows Apple’s structure for an app package. A Compose project follows the layers of Google’s guide to app architecture. Xcode and Android Studio show the groups those developers expect, and hand-written files can sit next to the generated ones.

The examples below come from `--app Expenses`. The [Expenses example](/guide/example) is checked in with all four projects.

## SwiftUI

```
Expenses.swiftpm/              iOS; on macOS the folder is Expenses/
  Package.swift
  Sources/
    App/ExpensesApp.swift      the @main App, which opens the first component
    Views/Expenses.swift       one View per component
    Views/ExpenseRow.swift
    Models/Expense.swift       @Observable model classes and route types
    Models/ExpenseRoute.swift
    Support/MvComputed.swift   Mavis Compiler’s runtime helpers (Mv…) and MavisStorage.swift
    Resources/                 bundled images
```

These are the groups of Apple’s SwiftUI sample apps: the app’s entry, its views, its models and what supports them. `Sources/` is one Swift target. The folders only group files, so every view and model can use every other one without an import. `Support/` holds only the helpers that the app uses, such as `MvComputed` for [cached computed values](/guide/reactivity#cached-computed-values), `MvPicture` for [images](/guide/images) or `MavisStorage` for [stored values](/guide/storage).

Without `--app`, Mavis Compiler writes `Views/`, `Models/`, `Support/` and `Resources/` directly under `--out`. Add them to an existing target.

## Compose

The Kotlin code is in one base package, taken from the app identifier. `--app Expenses` gives `com.example.expenses`, and `--id` chooses another. A part of the identifier that Kotlin does not accept as a name is adjusted: other characters become `_`, a leading digit gets a `_` before it, and a keyword gets a `_` after it.

```
Expenses/
  build.gradle.kts, settings.gradle.kts, gradlew, gradlew.bat, gradle/wrapper/
  gradle.properties                            Android
  src/main/AndroidManifest.xml                 Android
  src/main/baseline-prof.txt                   Android: baseline profile for the app’s package
  src/main/kotlin/com/example/expenses/
    MainActivity.kt                            Android entry
    Main.kt                                    desktop entry
    ui/Expenses.kt                             a composable and its private ExpensesState holder
    ui/ExpenseRow.kt
    model/Expense.kt                           model classes
    designsystem/Controls.kt                   and Navigation, Tabs, Fields, Picture, ImageDecoder,
                                               Presentations, Interaction, AnchoredList, Forms
    data/Json.kt                               and Http.kt, Storage.kt, StoragePlatform.kt
    util/Numbers.kt                            and Collections.kt, Lists.kt
```

The packages are the layers of Google’s guide to app architecture: a UI layer of composables and the state holders behind them, a data layer, the model, and a design system that the screens share.

| Package        | Holds                                                                                                                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui`           | The UI layer. Each component is a composable and a private state holder class, such as `ExpensesState`, that owns its state, computed values, functions and watchers. The composable keeps it with `remember`. |
| `model`        | The model classes, with observable fields.                                                                                                                                                                     |
| `designsystem` | The controls that the composables are drawn with: navigation, tabs, fields, pictures, sheets and alerts, pressable content, anchored lists and forms.                                                          |
| `data`         | The data layer: JSON codecs, HTTP and storage.                                                                                                                                                                 |
| `util`         | Helpers that give JavaScript’s answers for numbers, text and arrays.                                                                                                                                           |

Without `--app`, the base package is `mavis.generated`, and Mavis Compiler writes `ui/`, `model/`, `designsystem/`, `data/` and `util/` directly under `--out`, with only the files the components use. Copy them into a source set under `mavis/generated/`, and add the libraries that the copied files import:

| File                                               | Library                                               |
| -------------------------------------------------- | ----------------------------------------------------- |
| `util/Lists.kt`                                    | `org.jetbrains.kotlinx:kotlinx-collections-immutable` |
| `data/Json.kt`                                     | `org.jetbrains.kotlinx:kotlinx-serialization-json`    |
| `data/Http.kt`                                     | `com.squareup.okhttp3:okhttp` and Compose Material 3  |
| `designsystem/Fields.kt`, `Tabs.kt` and `Forms.kt` | Compose Material 3                                    |
| `designsystem/Presentations.kt`                    | Material 3 on Android, `compose.material` on desktop  |

### Android

The Android `namespace` is the base package, and the application ID is the app identifier. The launcher activity is `.MainActivity`, so a shell starts the app with:

```sh
adb shell am start -n com.example.expenses/.MainActivity
```

Release builds run R8 with code and resource shrinking (`isMinifyEnabled`, `isShrinkResources` and `proguard-android-optimize.txt`). They also ship `baseline-prof.txt`, a baseline profile that names every class and method of the app’s package, so Android can compile them ahead of time when the app is installed.

## Regenerating

The CLI writes only the files that changed and removes the ones its last build generated and this one does not. A project that version 0.2, published as Typewing, generated in one flat folder is moved over on its first build: the old `Sources/Expenses.swift` would declare the same type as the new `Sources/Views/Expenses.swift`, so the CLI removes the flat files that Typewing wrote, and keeps any other file. [Building again](/guide/app#building-again)
