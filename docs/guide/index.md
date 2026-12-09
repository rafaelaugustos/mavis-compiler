# What Typewing is

Write a native screen as a Vue single-file component or a React function component in TSX. Typewing checks the TypeScript and generates SwiftUI for iOS and macOS or Compose for Android and desktop. Build the app with Xcode or Gradle.

Typewing owns the UI vocabulary. A `Column` lays out views vertically, `Text` displays content, and `Button` accepts a click handler. The Vue and React frontends translate these elements into a shared typed intermediate representation (IR). Both native backends read that module. See [writing components in React](/guide/react) for TSX and hooks.

The [Expenses app](/guide/example) uses editable fields, component events, computed totals, filters and a toolbar across four projects. The [quick start](/guide/quick-start) shows how to run it. The [status table](/guide/status) describes the authoring and TypeScript features the compiler supports.
