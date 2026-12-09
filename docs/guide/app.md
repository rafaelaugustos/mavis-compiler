# An app that runs

`--app <Name>` creates a native project around the first component on the command line. Its root must have no required props. Imported components and shared models get their own generated files.

| Target              | Platform           | Project                                                |
| ------------------- | ------------------ | ------------------------------------------------------ |
| `swiftui` (default) | `mobile` (default) | `<Name>.swiftpm`, opened in Xcode                      |
| `swiftui`           | `desktop`          | Swift package with a macOS executable                  |
| `compose`           | `mobile`           | Android Gradle project, manifest and launcher activity |
| `compose`           | `desktop`          | Desktop JVM Gradle project with an application window  |

Pass `--id com.example.expenses` to give the app a stable storage namespace. On mobile it also sets the Apple bundle or Android application identifier. The default is derived from the application name under `com.example`. The source of each project is the Vue, React or Dart entry and its imports.

## Building again

A build writes only the files whose contents changed, so Xcode and Gradle recompile only what an edit touched. The command prints each file it created, changed or removed, then a summary line.

Each build records the files it wrote in `<out>/.typewing/`, one record for each app, target and platform. Sources built without `--app` are recorded by their entry files. The next build removes the recorded files it no longer generates, such as the view of a deleted component, and the directories this leaves empty. A first build has no record and removes nothing. Two apps built into the same `--out` keep separate records.

Typewing never removes a file it did not write. Your own files, `local.properties` and the build directories of Xcode and Gradle stay. A build with errors writes and removes nothing.

Add `--watch` to keep the command running. It builds again each time a source file under the current directory changes, and prints a status line for each build. After an error it keeps watching. Press Ctrl+C to stop.
