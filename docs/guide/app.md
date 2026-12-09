# An app that runs

`--app <Name>` creates a native project around the first component on the command line. Its root must have no required props. Imported components and shared models get their own generated files.

| Target              | Platform           | Project                                                |
| ------------------- | ------------------ | ------------------------------------------------------ |
| `swiftui` (default) | `mobile` (default) | `<Name>.swiftpm`, opened in Xcode                      |
| `swiftui`           | `desktop`          | Swift package with a macOS executable                  |
| `compose`           | `mobile`           | Android Gradle project, manifest and launcher activity |
| `compose`           | `desktop`          | Desktop JVM Gradle project with an application window  |

For mobile packages, `--id com.example.expenses` selects the bundle or Android application identifier. If omitted, the compiler derives a `com.example` identifier from the application name. The source of each project is the Vue, React or Dart entry and its imports. Regeneration overwrites generated files of the same name.
