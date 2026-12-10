# Jetpack Compose and Compose Desktop

Mavis Compiler generates Kotlin composables with Compose Foundation. Android hosts the screen in a `ComponentActivity`. Compose Desktop hosts the same composables in a JVM `Window`. Both projects include the Gradle Wrapper, the Kotlin Compose compiler plugin and explicit dependency versions.

```sh
# From examples/expenses after building the Mavis Compiler workspace
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --target compose --app Expenses --out android
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --target compose --platform desktop --app Expenses --out desktop
```

| Project | Prerequisites                                   | Command from its project directory                    |
| ------- | ----------------------------------------------- | ----------------------------------------------------- |
| Android | JDK 17, Android SDK 36, minimum device API 23   | `./gradlew assembleDebug` or `./gradlew installDebug` |
| Desktop | JDK 17 and a desktop session to open the window | `./gradlew build` or `./gradlew run`                  |

Use `react/Expenses.tsx` for React or `dart/expenses.dart` for Dart. Resolve Dart dependencies with `dart pub get` at the repository root first.

Use `gradlew.bat` on Windows. The wrapper downloads Gradle 8.14.3 and checks its distribution checksum. Gradle resolves plugins and dependencies on the first build. Android places the debug APK under `build/outputs/apk/debug/`. `./gradlew assembleRelease` shrinks the app with R8 and includes a baseline profile. Sign the release APK before installing it.

Each component becomes a composable and a private state holder class that the composable keeps with `remember`. `ref` values are observable state in the holder, and a computed value is a `derivedStateOf` that is worked out again only when what it reads changes. A React `useMemo` keeps its value until one of its listed dependencies changes. Model fields are observable, child components receive parameters and event callbacks, and keyed lists retain the identity of their rows. Appending to an array shares the elements already there, through a persistent list, instead of copying them. State lasts for the lifetime of the composition. Activity recreation or process death starts a fresh composition.

`Column`, `Row`, `Box`, scroll containers, editable text and actions use Compose primitives. The toolbar uses Foundation controls with accessible click actions. Named icons use packaged vector outlines. Glass uses a rounded translucent surface on Compose. Apple Liquid Glass and its grouping effect are specific to the SwiftUI backend.

Omit `--app` to generate Kotlin sources for an existing Compose project. They are written in the `ui`, `model`, `designsystem`, `data` and `util` packages under `mavis.generated`. Copy all of them, and add the libraries they import. [Project layout](/guide/project-layout) · [Expenses](/guide/example)
