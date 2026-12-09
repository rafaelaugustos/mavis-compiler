# Quick start

Use Node.js 22 or later. From this checkout, build the compiler and try both targets on a component:

```sh
npm ci
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target swiftui --out out/swift
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target compose --out out/kotlin
```

For React, use `fixtures/counter/react/Counter.tsx` in either command.

For a runnable app, the compiler follows the root component's imports and generates its host project. For Dart, run `dart pub get` at the repository root first. Use `src/Expenses.vue`, `react/Expenses.tsx` or `dart/expenses.dart` as the entry in any of the four commands.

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

## Create a project

The creator's platform picker accepts any combination of the four destinations. On the command line, pass a comma-separated list to `--platforms`. The default is iOS.

| Destination                   | `--platforms` value | Run script        |
| ----------------------------- | ------------------- | ----------------- |
| iOS (SwiftUI)                 | `mobile`            | `npm run ios`     |
| Android (Jetpack Compose)     | `android`           | `npm run android` |
| macOS (SwiftUI)               | `desktop`           | `npm run mac`     |
| Desktop JVM (Compose Desktop) | `compose-desktop`   | `npm run desktop` |

From a built checkout, choose Vue, React or Dart independently of the destinations.

```sh
# Vue for iOS and Android
node packages/create-typewing/dist/cli.js phone-app --platforms mobile,android --yes --no-install

# React for all four destinations
node packages/create-typewing/dist/cli.js my-app --framework react --platforms mobile,android,desktop,compose-desktop --yes --no-install

# Dart for all four destinations
node packages/create-typewing/dist/cli.js notes --framework dart --platforms mobile,android,desktop,compose-desktop --yes --no-install
```

In the starter, `npm run build` generates a native project for each selected destination. Each run script launches its own platform. A direct `typewing build` invocation generates one target and platform combination.

The starter contains `App`, `TaskRow`, a typed model and a run script for each selected platform. Vue is the default and uses `.vue` files. React uses `.tsx` files. Dart uses `lib/app.dart` and requires the Dart SDK. Run `dart pub get` after installing the npm packages. The generated manifest references the creator’s release series. The checked-in Expenses example runs directly with the local compiler.
