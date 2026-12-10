---
title: 'Status and limits'
description: 'What compiles today, area by area, and what is refused.'
---

# Status and limits

Vue, React and Dart compile to SwiftUI for iOS and macOS and to Compose for Android and desktop. The [Dart guide](/guide/dart) describes the supported Dart subset. The table below uses Vue syntax. The [React guide](/guide/react) covers JSX, hooks, controlled inputs and the limits specific to React.

| Area                       | Supported                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Components                 | `.vue` files with `<script setup lang="ts">` and a template with one root, importing one another                                                                                                        |
| Props, events              | `defineProps<{ … }>()`, [defaults](/guide/components#defaults) by `withDefaults` or destructuring, `defineEmits<{ name: [value: type] }>()`, `emit`, `:prop`, `@event`, `$event` on a tag               |
| Models                     | [`defineModel<T>()`](/guide/components#v-model-on-a-component) in a component, `v-model` and `v-model:name` where it is shown                                                                           |
| State                      | `ref` of a number, a string, a boolean, an object or an array of those, with a constant initial value; [`reactive`](/guide/components#reactive) of an object                                            |
| Objects                    | `interface` and `type` with fields that are always there, in a component or in a `.ts` file that components import, and `ref({ … })`                                                                    |
| Values that may be missing | [`T \| null`, `?`, `??`, `?.`, `!== null` and narrowing](/guide/optionals) in states, props, fields, functions and `find` without a fallback                                                            |
| Computed values            | `computed` with a function that only returns an expression                                                                                                                                              |
| Watchers                   | `watch` on one source or several, each a ref, a computed value or a getter, with `immediate` and `deep`; `watchEffect`                                                                                  |
| Functions                  | With parameters and a result; `function` declarations and arrow functions                                                                                                                               |
| Variables                  | `const` and `let` with a first value, in a function, a handler, a watcher or an effect, and `const { a, b: renamed } = object`                                                                          |
| Statements                 | Assignment (`=`, `+=`, `-=`, `*=`, `/=`) to a state, a variable or a field, `++`, `--`, `if` and `else`, `return`, calls to the component's functions                                                   |
| Loops                      | Counted `for`, and `for…of` over an array or its `entries()`                                                                                                                                            |
| Values                     | Literals, template literals, arrays, objects, fields, calls, `+ - * / %`, string concatenation, `=== !== < <= > >=`, `&& \|\| !`, `? :`, `.length`                                                      |
| Arrays                     | `filter`, `map`, `some`, `every`, `findIndex`, `reduce` with a value to start from, `includes`, `indexOf`, `array[index]` with a known bound or fallback, `[...spread]`, `push`, `splice(start, count)` |
| Finding and sorting        | `find` and `findLast` with `?? fallback`, `slice`, `toSorted` and `sort` with a function that compares, or without one for strings                                                                      |
| Strings                    | `trim`, `toUpperCase`, `toLowerCase`, `includes`, `startsWith`, `endsWith`, `split(separator)`, `slice` in Compose, `.length`, `String(value)`, `toString()`                                            |
| Numbers                    | `Number(text)`, `isNaN`, `Number.isNaN`, `toFixed(digits)`, `Math.round`, `Math.floor`, `Math.ceil`, `Math.trunc`, `Math.abs`, `Math.max` and `Math.min`                                                |
| Template                   | Static attributes, `:attribute`, `@event`, `v-model`, `v-if`, `v-else-if`, `v-else`, `v-show`, `v-for` over an array or a number, `<template>`                                                          |
| Slots                      | In Vue, [`<slot>`, named slots and fallbacks](/guide/components#slots), filled between a component's tags and by `<template #name>`, and given on to another component                                  |
| Elements                   | `Column`, `Row`, `Stack`, `Box`, `Grid`, `Text` and `Button` with text children or `:text`, `Input` and `Toggle` with `v-model`                                                                         |
| Screens                    | Typed `Navigation` paths, app-defined screens with Back, `Screen`, `Toolbar`, `Action`, `Scroll` and semantic icons                                                                                     |
| Native lists               | [Keyed lazy rows, initial alignment, explicit scroll and conditional end-follow](/guide/list-position) in `List` (`ListView` in Dart)                                                                   |
| Selection and presentation | A string `Picker`, confirmation `Alert` and modal `Sheet` for an app screen                                                                                                                             |
| Tabs and search            | [Tabs and Tab](/guide/tabs) with independent navigation paths, [native search](/guide/search) on a Screen                                                                                               |
| Text, dates and pictures   | [Growing fields, keyboard focus and disabled actions](/guide/inputs), [Pressable](/guide/pressable), a [calendar day picker](/guide/dates), and [per-item bundled assets or URI images](/guide/images)  |
| HTTP                       | [Typed JSON through `request()` or `Request`](/guide/http), loading and retry, search, pull to refresh, POST, PATCH, DELETE and field errors                                                            |
| Native forms               | [Form, Section, Progress and Input options](/guide/forms) across all four destinations                                                                                                                  |
| Local storage              | [`stored(key, initial)`](/guide/storage) restores app-owned scalars, lists and typed records on launch                                                                                                  |
| Native code                | [Views and functions written in Swift and Kotlin](/guide/native-code), declared in TypeScript or Dart and called directly, with the packages and permissions they need                                  |
| An app                     | `--app` creates an Apple Swift package or a Gradle project for Android or desktop, [laid out as each platform recommends](/guide/project-layout)                                                        |
| Glass                      | `Glass` and `GlassGroup` with a native Apple material and a Compose translucent fallback                                                                                                                |
| Styles                     | `<style scoped>` with rules for classes and tags, and the same properties as attributes: size, alignment, margin, padding, colors, corners, font                                                        |

The website tracks the repository, and the latest release on npm is `0.3.0`. The sidebar marks what it brought as New or Updated: typed navigation paths, `List`, tabs, search, `Picker`, `Alert`, `Sheet`, `TextArea`, `DatePicker`, `Pressable`, images, HTTP, forms, storage, counted loops, `for…of`, finding and sorting, slots, defaults, `v-model` on a component, `reactive`, editor types, `--watch` and the current project layout. The [quick start](/guide/quick-start) uses the public release.

## Refused

Everything else is refused, including `while`, `for…in`, `break` and `continue`, a `for…of` that changes the array it goes over or goes over a string, taking an array apart and the rest of an object or defaults outside props, `sort` without a function on anything but strings, `split('')` and a limit, `slice` on a string in SwiftUI, a single or spread argument to `Math.max` and `Math.min`, the array, string and number methods not listed (`pop`, `join`, `replace`, `padStart` and `parseFloat` among them), `v-for` over an object, `reactive` of anything but an object, scoped slots, `:modelValue` with `@update:modelValue` in place of `v-model`, imports other than Vue's, Mavis Compiler's storage marker, components and types, and the styles [listed above](/guide/layout-and-style).

See [platform behaviour](/guide/differences) for host-specific details.
