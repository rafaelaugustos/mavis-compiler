---
title: 'Status and limits'
description: 'What compiles today, area by area, and what is refused.'
---

# Status and limits

Typewing is an experiment at its first slices: one component at a time, from source to Swift.

| Area            | Supported                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Components      | `.vue` files with `<script setup lang="ts">` and a template with one root, importing one another                                                                                                             |
| Props, events   | `defineProps<{ … }>()` with props that are always given, `defineEmits<{ name: [value: type] }>()`, `emit`, and `:prop`, `@event`, `$event` on a tag                                                          |
| State           | `ref` of a number, a string, a boolean, an object or an array of those, with a constant initial value                                                                                                        |
| Objects         | `interface` and `type` with fields that are always there, in a component or in a `.ts` file that components import, and `ref({ … })`                                                                         |
| Computed values | `computed` with a function that only returns an expression                                                                                                                                                   |
| Watchers        | `watch` on one source or several, each a ref, a computed value or a getter, with `immediate` and `deep`; `watchEffect`                                                                                       |
| Functions       | With parameters and a result; `function` declarations and arrow functions                                                                                                                                    |
| Variables       | `const` and `let` with a first value, in a function, a handler, a watcher or an effect                                                                                                                       |
| Statements      | Assignment (`=`, `+=`, `-=`, `*=`, `/=`) to a state, a variable or a field, `++`, `--`, `if` and `else`, `return`, calls to the component's functions                                                        |
| Values          | Literals, template literals, arrays, objects, fields, calls, `+ - * /`, string concatenation, `=== !== < <= > >=`, `&& \|\| !`, `? :`, `.length`                                                             |
| Arrays          | `filter`, `map`, `some`, `every`, `findIndex`, `reduce` with a value to start from, `includes`, `indexOf`, `[...spread]`, `push`, `splice(start, count)`                                                     |
| Strings         | `trim`, `toUpperCase`, `toLowerCase`, `includes`, `startsWith`, `endsWith`, `.length`, `String(value)`, `toString()`                                                                                         |
| Numbers         | `Number(text)`, `isNaN`, `Number.isNaN`, `toFixed(digits)`, `Math.round`, `Math.floor`, `Math.ceil`, `Math.trunc`, `Math.abs`                                                                                |
| Template        | Static attributes, `:attribute`, `@event`, `v-model`, `v-if`, `v-else-if`, `v-else`, `v-show`, `v-for` over an array or a number, `<template>`                                                               |
| Elements        | `StackLayout` (`orientation`), `GridLayout` (`rows` or `columns`), `Label` (`text`), `Button` (`text`, `tap`), `TextField`, `Switch` (`v-model`)                                                             |
| Screens         | `Frame`, `Page` (`actionBarHidden`), `ActionBar` (`title`, `iosLargeTitle`), `ActionItem` (`text`, `icon`, `ios.systemIcon`, `ios.position`, `tap`), `ScrollView` (`orientation`), `Image` (`src="sys://…"`) |
| An app          | `--app <Name>` writes a Swift package that Xcode opens as an app for iOS 17, which opens on a component with no props                                                                                        |
| Glass           | Jolt's `GlassView` (`glassStyle`, `glassRadius`, `glassTint`, `glassInteractive`) and `GlassContainer` (`glassSpacing`)                                                                                      |
| Styles          | `<style scoped>` with rules for classes and tags, and the same properties as attributes: size, alignment, margin, padding, colors, corners, font                                                             |

## Refused

Everything else is refused, including loops, destructuring, the array, string and number methods not listed (`find`, `slice`, `sort`, `pop`, `split`, `replace`, `parseFloat` and `Math.max` among them), `v-for` over an object, `reactive`, slots, optional props, imports other than Vue's, components and types, and the styles [listed above](/guide/layout-and-style). What compiles still differs from the NativeScript app in [a few ways](/guide/differences).

## Next

Next, one fixture at a time: going from one screen to another, then optional props and slots.
