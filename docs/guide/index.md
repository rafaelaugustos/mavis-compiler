# What Typewing is

Typewing compiles Vue single-file components into SwiftUI and Kotlin Compose. Write the screen in Vue with TypeScript, run the compiler, then build the generated project with Xcode or Gradle. The app executes native code. Vue supplies the authoring syntax and types at build time.

Typewing owns the UI vocabulary. A `Column` lays out views vertically, `Text` displays content, and `Button` accepts a click handler. The Vue frontend resolves these tags, directives and expressions into a typed intermediate representation (IR). Both backends read that same module. A future React frontend can share the component definitions.

The [Expenses app](/guide/example) uses editable fields, component events, computed totals, filters and a toolbar across four projects. The [quick start](/guide/quick-start) shows how to run it. The [status table](/guide/status) describes the subset of Vue and TypeScript the compiler supports.
