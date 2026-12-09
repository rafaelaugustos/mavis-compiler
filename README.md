<p align="center">
  <img src=".github/assets/logo.png" alt="Typewing" width="260">
</p>

<h1 align="center">Typewing</h1>

<p align="center">
  An experimental compiler that turns TypeScript UI code into native <a href="https://developer.apple.com/swiftui/">SwiftUI</a> views, starting with <a href="https://nativescript.org">NativeScript</a>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-experimental-e8604c" alt="Status: experimental">
  <img src="https://img.shields.io/badge/source-NativeScript--Vue-3b6fd4" alt="Source: NativeScript-Vue">
  <img src="https://img.shields.io/badge/target-SwiftUI-2f9e6b" alt="Target: SwiftUI">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-f2b84b" alt="MIT license"></a>
</p>

<table>
<tr>
<th>Counter.vue</th>
<th>Counter.swift</th>
</tr>
<tr>
<td>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)

function increment() {
  count.value++
}
</script>

<template>
  <StackLayout>
    <Label :text="`Count: ${count}`" />
    <Button text="Increment" @tap="increment" />
  </StackLayout>
</template>
```

</td>
<td>

```swift
import SwiftUI

struct Counter: View {
    @State private var count: Int = 0

    var body: some View {
        VStack(spacing: 0) {
            Text(verbatim: "Count: \(count)")
            Button {
                increment()
            } label: {
                Text(verbatim: "Increment")
            }
        }
    }

    private func increment() {
        count += 1
    }
}
```

</td>
</tr>
</table>

A NativeScript app ships a JavaScript engine and builds its views at run time. Typewing takes the other route for the part of an app that is user interface: it reads a component at build time and writes the SwiftUI view a developer would have written by hand. A `ref` becomes `@State`, a function becomes a method, the template becomes `body`. The result is plain Swift, with no JavaScript engine and nothing of NativeScript left at run time.

Typewing translates a subset of TypeScript and of NativeScript, and today that subset is small. Code outside it stops the build with the file and the line. Typewing never writes Swift that behaves differently from the source.

Sources and targets meet in an intermediate representation, so a new source framework or a new target is one package, not a rewrite. NativeScript-Vue and SwiftUI are the first pair. Jetpack Compose, React Native and Flutter are meant to follow.

## Features

- [Readable SwiftUI](#what-you-write-and-what-you-get): one `View` per component, with the names you gave your state and functions.
- [Checked by TypeScript](#type-checking): the script and the template, with errors reported at their line in the `.vue` file.
- [Refusals instead of guesses](#refusals): what cannot be translated is named, with its file, line and column.
- [`Int` where the code allows it](#numbers): a number that only ever holds integers is not held as a `Double`.
- [Text exactly as written](#text): no localization lookup, Markdown or number formatting added on the way.
- [Sources and targets apart](#how-it-works): one representation between them, as plain data.
- [Swift that compiles](#development): the expected output of every fixture is type-checked with `swiftc` in the test suite.

## Quick start

Typewing is not on npm yet. It needs Node.js 22 or later.

```sh
git clone https://github.com/rafaelaugustos/typewing.git
cd typewing
npm install
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/nativescript-vue/Counter.vue --out out
```

That writes `out/Counter.swift`, which can be added to any SwiftUI target. `build` takes one or more `.vue` files and writes one Swift file per component into the `--out` directory.

## What you write and what you get

| NativeScript-Vue                              | SwiftUI                                                 |
| --------------------------------------------- | ------------------------------------------------------- |
| `const count = ref(0)`                        | `@State private var count: Int = 0`                     |
| `const title = ref('Scoreboard')`             | `@State private var title: String = "Scoreboard"`       |
| `function increment() { count.value++ }`      | `private func increment() { count += 1 }`               |
| `const reset = () => { home.value = 0 }`      | `private func reset() { home = 0 }`                     |
| `<StackLayout>`                               | `VStack(spacing: 0) { … }`                              |
| `<StackLayout orientation="horizontal">`      | `HStack(spacing: 0) { … }`                              |
| `<Label :text="title" />`                     | `Text(verbatim: title)`                                 |
| ``<Label :text="`Count: ${count}`" />``       | `Text(verbatim: "Count: \(count)")`                     |
| `<Label :text="'Total: ' + (home + away)" />` | `Text(verbatim: "Total: \(home + away)")`               |
| `<Button text="Reset" @tap="reset" />`        | `Button { reset() } label: { Text(verbatim: "Reset") }` |
| `@tap="home++"`                               | `home += 1`                                             |

[`fixtures/`](./fixtures) holds complete components with the Swift each one produces.

## Type checking

Before anything is translated, the component is checked by TypeScript: the script, and every expression of the template with refs unwrapped as a template unwraps them. A component with a type error is not compiled, and the error points at the `.vue` file:

```vue
<Label :text="`Total: ${total}`" />
<Button text="Add" @tap="count = 'one'" />
```

```
src/Total.vue:9:29: error: TS2304: Cannot find name 'total'. [typescript]
src/Total.vue:10:30: error: TS2322: Type 'string' is not assignable to type 'number'. [typescript]
```

Types are also what the output is built from. The Swift type of a state is the type TypeScript gave its `ref`.

## Refusals

When Typewing meets code it does not translate yet, the build stops there:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visits = ref(0)

function visit() {
  visits.value = Math.min(visits.value + 1, 99)
}
</script>

<template>
  <StackLayout>
    <Label :text="`Visits: ${visits}`" fontSize="20" />
    <Button text="Visit" @tap="visit" />
  </StackLayout>
</template>
```

```
src/Profile.vue:7:18: error: This expression is not supported yet (CallExpression) [unsupported-expression]
src/Profile.vue:13:40: error: fontSize is not supported on Label yet [unknown-attribute]
```

One build reports every refusal of a component, and no file is written for it. An attribute Typewing does not know is refused like any other code. It is never dropped, because a view that silently loses its font size is a different view.

## Numbers

JavaScript has one number type and Swift has several. Typewing holds a state as an `Int` when its initial value and every value assigned to it are integers, and as a `Double` otherwise. Where the two meet, it converts:

```ts
const count = ref(0)
const ratio = ref(1)

function scale() {
  count.value++
  ratio.value /= 2
  ratio.value = ratio.value * count.value
}
```

```swift
@State private var count: Int = 0
@State private var ratio: Double = 1.0

private func scale() {
    count += 1
    ratio /= 2.0
    ratio = ratio * Double(count)
}
```

## Text

A string literal given to SwiftUI's `Text` is a localization key and is read as Markdown, and a number interpolated into it is formatted for the locale: `Text("\(2026)")` shows `2,026`. None of that is in the source, so Typewing emits `Text(verbatim:)`, which shows the string as it is.

## How it works

```
Counter.vue
  │  frontend: reads the component, checks it with TypeScript
  ▼
intermediate representation: state, functions and a view tree, as plain data
  │  backend: writes the target's code
  ▼
Counter.swift
```

| Package                                                     | What it holds                                          |
| ----------------------------------------------------------- | ------------------------------------------------------ |
| [`@typewing/ir`](./packages/ir)                             | The intermediate representation, spans and diagnostics |
| [`@typewing/typescript`](./packages/typescript)             | Typed TypeScript lowered to the representation         |
| [`@typewing/nativescript-vue`](./packages/nativescript-vue) | Frontend: Vue's syntax and NativeScript's elements     |
| [`@typewing/swiftui`](./packages/swiftui)                   | Backend: SwiftUI                                       |
| [`@typewing/compiler`](./packages/compiler)                 | The pipeline and the command line                      |

A frontend never imports a backend, and a test fails when one does. Inside the NativeScript-Vue frontend, Vue's syntax and NativeScript's elements are kept apart too, so that NativeScript with another framework reuses the elements and React Native reuses nothing of NativeScript.

[docs/architecture.md](./docs/architecture.md) covers the representation, how a component is typed, and how to add an element, a source or a target.

## Sources and targets

| Source           | Status                                   |
| ---------------- | ---------------------------------------- |
| NativeScript-Vue | First slice, described below             |
| React Native     | Planned                                  |
| Flutter          | Planned, with a frontend written in Dart |

| Target          | Status                       |
| --------------- | ---------------------------- |
| SwiftUI         | First slice, described below |
| Jetpack Compose | Planned                      |

## Status and limits

Typewing is an experiment at its first slice: one component, from source to Swift.

| Area       | Supported                                                                                |
| ---------- | ---------------------------------------------------------------------------------------- |
| Components | One `.vue` file with `<script setup lang="ts">` and a template with one root element     |
| State      | `ref` of a number, string or boolean, with a constant initial value                      |
| Functions  | Without parameters; `function` declarations and arrow functions                          |
| Statements | Assignment (`=`, `+=`, `-=`, `*=`, `/=`), `++`, `--`, calls to the component's functions |
| Values     | Literals, template literals, `+ - * /`, string concatenation                             |
| Template   | Static attributes, `:attribute`, `@event`                                                |
| Elements   | `StackLayout` (`orientation`), `Label` (`text`), `Button` (`text`, `tap`)                |

Everything else is refused, including `v-if`, `v-for`, `v-model`, `computed`, props, imports other than `vue`, and CSS. What compiles still differs from the NativeScript app in these ways:

- **Layout.** A `StackLayout` stretches its children and starts at the top. The `VStack` it becomes centers them. Alignment and sizing are not in the representation yet.
- **Integers.** A Swift `Int` traps on overflow where a JavaScript number loses precision.
- **Fractions in text.** A `Double` shown as text is refused until Typewing formats it as JavaScript does.

Next, one fixture at a time: conditionals and lists, `computed`, props and events between components, `v-model`, then layout and CSS.

## Development

```sh
npm test            # the suite; on a Mac with Xcode it type-checks the generated Swift
npm run typecheck   # sources and tests
npm run build
npm run format
```

Every fixture is one app at each stage of the pipeline:

```
fixtures/counter/
  nativescript-vue/Counter.vue   the source
  ir.json                        what the frontend makes of it
  swiftui/Counter.swift          what the backend writes
```

The frontend is tested from the source to `ir.json`, the backend from `ir.json` to Swift, and the compiler from end to end. Refusals have their own cases under `packages/*/test/refusals/`: a source file next to the report it must produce. After an intended change, `npx vitest run -u` rewrites the expected files.

## Prior art

[nstudio/nativescript-compiler](https://github.com/nstudio/nativescript-compiler) compiles a whole NativeScript app, `@nativescript/core` included, to Swift and Kotlin with JavaScript's semantics, over UIKit and the Android SDK. Typewing's rule of refusing what it cannot translate faithfully comes from there. The two differ in what they produce: that compiler keeps NativeScript's own views, and Typewing writes SwiftUI.

## License

[MIT](./LICENSE).
