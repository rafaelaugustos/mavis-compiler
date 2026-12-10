# An app that runs

`--app <Name>` creates a native project around the first component on the command line. Its root must have no required props. Imported components and shared models get their own generated files.

| Target              | Platform           | Project                                                                                       |
| ------------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| `swiftui` (default) | `mobile` (default) | `<Name>.swiftpm`, opened in Xcode, or an Xcode project for [entitlements](/guide/release#ios) |
| `swiftui`           | `desktop`          | Swift package with a macOS executable                                                         |
| `compose`           | `mobile`           | Android Gradle project, manifest and launcher activity                                        |
| `compose`           | `desktop`          | Desktop JVM Gradle project with an application window                                         |

Its version, build, icon, splash, Apple team and entitlements come from [`mavis.json`](/guide/release#mavis-json). Pass `--id com.example.expenses` to give the app a stable storage namespace. On mobile it also sets the Apple bundle or Android application identifier, and on Compose it is the Kotlin package of the generated code. The default is derived from the application name under `com.example`. The source of each project is the Vue, React or Dart entry and its imports.

The files follow each platform's own structure: `App/`, `Views/`, `Models/` and `Support/` in a Swift package, and `ui`, `model`, `designsystem`, `data` and `util` packages in a Compose project. Android release builds are shrunk with R8 and ship a baseline profile. [Project layout](/guide/project-layout)

## Building again

A build writes only the files whose contents changed, so Xcode and Gradle recompile only what an edit touched. The command prints each file it created, changed or removed, then a summary line.

Each build records the files it wrote in `<out>/.mavis/`, one record for each app, target and platform. Sources built without `--app` are recorded by their entry files. The next build removes the recorded files it no longer generates, such as the view of a deleted component, and the directories this leaves empty. Two apps built into the same `--out` keep separate records.

A first build has no record. It removes only the files that 0.2 generated in its single flat folder, recognized by their first line or by a helper's name.

Mavis Compiler never removes a file it did not write. Your own files, `local.properties` and the build directories of Xcode and Gradle stay. A build with errors writes and removes nothing.

Add `--watch` to keep the command running. It builds again each time a source file under the current directory changes, and prints a status line for each build. After an error it keeps watching. Press Ctrl+C to stop.

## Running on a simulator or a device

Add `--run` to build the app with Xcode or Gradle, install it and open it, so that no IDE has to be open:

```sh
mavis-compiler build src/App.vue --app Shop --out ios --watch --run
mavis-compiler build src/App.vue --app Shop --out android --target compose --watch --run
```

With `--watch`, every save that changes the generated files builds the app again and opens it again where it runs. A save that changes nothing generated does not, and a failed native build is tried again on the next save. Xcode and Gradle say what failed, and the command keeps watching.

| Target    | Where it opens                                                                                 | Needs                                  |
| --------- | ---------------------------------------------------------------------------------------------- | -------------------------------------- |
| `swiftui` | The iOS simulator already open, or else the first iPhone of the newest iOS, which is started   | A Mac with Xcode                       |
| `compose` | The Android device or emulator already connected, or else the first emulator, which is started | The Android SDK, and JDK 17 for Gradle |

`--device` chooses where, by a name, a part of it, or an identifier: a simulator, as in `--device "17 pro"`; an iPhone or iPad connected to the Mac, which runs the app signed by the `ios.team` of `mavis.json`; or an Android device, by its serial or model, or an emulator, which is started unless it runs. When a part of a name could be several, the build says which. `mavis-compiler devices` lists what `--device` can name, and a new project runs it as `pnpm devices`; `pnpm dev --device "17 pro"` gives it to the dev script.

On an iPhone, what the app logs shows in the Console app of the Mac, and flows play only on a simulator. The Android SDK is found through `ANDROID_HOME`, or where Android Studio installs it. Xcode keeps what it builds in `<out>/.build/xcode`, and Gradle in the project's `build` folder.

`--run` opens apps built for `--platform mobile`. A desktop app runs with `swift run` or `./gradlew run`.

`--flow` plays a [UI flow](/guide/flows) on the app that `--run` opened, once for each file it is given, and fails when a step does not pass.
