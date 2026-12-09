# Quick start

Use Node.js 22 or later. From this checkout, build the compiler and try both targets on a component:

```sh
npm ci
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target swiftui --out out/swift
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target compose --out out/kotlin
```

For a runnable app, the compiler follows the root component's imports and generates its host project. The same source works for all four:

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

The project creator in this checkout offers Vue and a choice of iOS, macOS, Android and Compose Desktop. To inspect a starter before the packages in this checkout are published, run the local creator from the repository root:

```sh
node packages/create-typewing/dist/cli.js my-app --platforms mobile,desktop,android,compose-desktop --no-install
```

The starter includes `src/App.vue`, `src/TaskRow.vue`, `src/models.ts`, a TypeScript config and one run script per selected platform. It pins the compiler's release series in `package.json`. Install the matching packages for that version before running the starter. The checked-in Expenses example above uses the local compiler directly.
