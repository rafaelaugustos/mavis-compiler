# Expenses

The Vue, React and Dart versions of Expenses share the same desktop interaction test. Each records expenses, filters open items and shows both totals. Open **Groceries** from the filtered list, choose **Mark as paid**, then go back to see the remaining 49.00. See [Expenses.vue](src/Expenses.vue), [Expenses.tsx](react/Expenses.tsx) and [expenses.dart](dart/expenses.dart).

| Build                       | Project                                    |
| --------------------------- | ------------------------------------------ |
| SwiftUI for iOS             | [Expenses.swiftpm](ios/Expenses.swiftpm)   |
| SwiftUI for macOS           | [Swift package](macos/Expenses)            |
| Jetpack Compose for Android | [Android Gradle project](android/Expenses) |
| Compose Desktop             | [Desktop Gradle project](desktop/Expenses) |

![Expenses rendered by the generated Compose desktop app](../../docs/public/expenses-compose.png)

## Rebuild and run

Use Node.js 22 or later. From this checkout, build the compiler and try both targets on a component:

```sh
npm ci
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target swiftui --out out/swift
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target compose --out out/kotlin
```

For a runnable app, the compiler follows the root component's imports and generates its host project. For Dart, run `dart pub get` at the repository root first. Use `src/Expenses.vue`, `react/Expenses.tsx` or `dart/expenses.dart` in any of the four commands.

```sh
cd examples/expenses
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --out ios
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --platform desktop --out macos
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --target compose --out android
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --target compose --platform desktop --out desktop
```

| Host            | Run from `examples/expenses`                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| iOS 17+         | `open ios/Expenses.swiftpm` and run in Xcode                                                            |
| macOS 14+       | `swift run --package-path macos/Expenses`                                                               |
| Android         | `cd android/Expenses && ./gradlew assembleDebug` to build the APK, or open the folder in Android Studio |
| Compose Desktop | `cd desktop/Expenses && ./gradlew run`                                                                  |

Compose projects need JDK 17 and a first Gradle dependency download. Android builds also need Android SDK 36.
