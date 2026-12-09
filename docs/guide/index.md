---
title: 'What Typewing is'
description: 'A compiler from NativeScript-Vue components to SwiftUI views, which refuses what it cannot translate faithfully.'
---

# What Typewing is

A NativeScript app ships a JavaScript engine and builds its views at run time. Typewing takes the other route for the part of an app that is user interface: it reads a component at build time and writes the SwiftUI view a developer would have written by hand. A `ref` becomes `@State`, a `computed` becomes a computed property, a function becomes a method, an interface becomes a class, the template becomes `body`. The result is plain Swift, with no JavaScript engine and nothing of NativeScript left at run time.

Typewing translates a subset of TypeScript and of NativeScript, and today that subset is small. Code outside it stops the build with the file and the line. Typewing never writes Swift that behaves differently from the source.

Sources and targets meet in an intermediate representation, so a new source framework or a new target is one package, not a rewrite. NativeScript-Vue and SwiftUI are the first pair. Jetpack Compose, React Native and Flutter are meant to follow.

## What it does

- [Readable SwiftUI](/guide/views): one `View` per component, with the names you gave your state and functions.
- [Conditions and lists](/guide/conditions-and-lists): `v-if`, `v-else`, `v-show` and `v-for` become `if`, `else` and `ForEach`.
- [Objects and functions](/guide/objects-and-functions): an interface becomes an observable class, and a function keeps its parameters and its result.
- [Variables and arrays](/guide/variables-and-arrays): `const` and `let`, and the methods a list lives on, from `filter`, `map` and `reduce` to `splice`.
- [Components](/guide/components): props become constants of the view, events become closures, and an import becomes a view inside another.
- [Inputs](/guide/inputs): `v-model` on a `TextField` or a `Switch` becomes a binding.
- [Layout and style](/guide/layout-and-style): layouts place their children as NativeScript does, and scoped CSS becomes modifiers.
- [Screens](/guide/screens) and [glass](/guide/glass): a `Page` and its `ActionBar` become a navigation bar with its title and buttons, and Liquid Glass comes with a fallback.
- [An app that runs](/guide/app): `--app` writes a package that Xcode opens as an app for an iPhone and an iPad, or one that runs on a Mac, with no project file to keep.
- [Computed values, watchers and effects](/guide/reactivity): `computed` becomes a computed property, `watch` and `watchEffect` become `onChange`.
- [Checked by TypeScript](/guide/type-checking): the script and the template, with errors reported at their line in the `.vue` file.
- [Refusals instead of guesses](/guide/refusals): what cannot be translated is named, with its file, line and column.
- [`Int` where the code allows it](/guide/numbers): a number that only ever holds integers is not held as a `Double`.
- [Text exactly as written](/guide/strings-and-numbers#text-as-written): no localization lookup, Markdown or number formatting added on the way.
- [Strings and numbers as JavaScript has them](/guide/strings-and-numbers): `trim`, `includes`, `Number()`, `toFixed` and `Math.round` give in Swift what they give in JavaScript.
- [Sources and targets apart](/guide/how-it-works): one representation between them, as plain data.
- [Swift that compiles](/guide/development): the expected output of every fixture is type-checked with `swiftc` in the test suite.

## Where to go next

- [Quick start](/guide/quick-start) builds a first view, and then an app.
- [The example app](/guide/example) is a whole screen with what is written from it.
- [Status and limits](/guide/status) lists what compiles today, and [differences](/guide/differences) what it does not do as NativeScript does.
