# An app that runs

`--app <Name>` creates a native project around the first component on the command line. Its root must have no required props. Imported components and shared models get their own generated files.

| Target              | Platform           | Project                                                |
| ------------------- | ------------------ | ------------------------------------------------------ |
| `swiftui` (default) | `mobile` (default) | `<Name>.swiftpm`, opened in Xcode                      |
| `swiftui`           | `desktop`          | Swift package with a macOS executable                  |
| `compose`           | `mobile`           | Android Gradle project, manifest and launcher activity |
| `compose`           | `desktop`          | Desktop JVM Gradle project with an application window  |

Pass `--id com.example.expenses` to give the app a stable storage namespace. On mobile it also sets the Apple bundle or Android application identifier, and on Compose it is the Kotlin package of the generated code. The default is derived from the application name under `com.example`. The source of each project is the Vue, React or Dart entry and its imports. Regeneration overwrites generated files of the same name.

The files follow each platform's own structure: `App/`, `Views/`, `Models/` and `Support/` in a Swift package, and `ui`, `model`, `designsystem`, `data` and `util` packages in a Compose project. Android release builds are shrunk with R8 and ship a baseline profile. [Project layout](/guide/project-layout)
