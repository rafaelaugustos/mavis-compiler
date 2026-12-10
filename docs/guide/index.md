# What Mavis Compiler is

Write a native screen as a Vue single-file component, a React function component in TSX or a Dart component class. Mavis Compiler checks the source and its imports and generates SwiftUI for iOS and macOS or Compose for Android and desktop. Build the app with Xcode or Gradle.

Mavis Compiler owns the UI vocabulary. A `Column` lays out views vertically, `Text` displays content, and `Button` accepts a click handler. The three frontends translate these elements into a shared typed intermediate representation (IR). Both native backends read that module. The [native component reference](/guide/native-components) lists each element and its SwiftUI and Compose output. See [writing components in React](/guide/react) for TSX and hooks, or [writing components in Dart](/guide/dart) for Dart classes and collection syntax.

The [Expenses app](/guide/example) uses editable fields, component events, computed totals, filters and a toolbar across four projects. The [quick start](/guide/quick-start) walks through creating a Vue app with pnpm or adding a native screen to an existing project. The [status table](/guide/status) describes the authoring and TypeScript features the compiler supports.
