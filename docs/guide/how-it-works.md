---
title: 'How it works'
description: 'A frontend reads the source, a backend writes the target, and one representation sits between them.'
---

# How it works

```
Counter.vue
  │  frontend: reads the component, checks it with TypeScript
  ▼
intermediate representation: models, state, computed values, functions, watchers and a view tree, as plain data
  │  backend: writes the target's code
  ▼
Counter.swift
```

| Package                                                                                                                      | What it holds                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`@rafaelaugusto/typewing-ir`](https://github.com/rafaelaugustos/typewing/tree/main/packages/ir)                             | The intermediate representation, spans and diagnostics                                      |
| [`@rafaelaugusto/typewing-typescript`](https://github.com/rafaelaugustos/typewing/tree/main/packages/typescript)             | Typed TypeScript lowered to the representation                                              |
| [`@rafaelaugusto/typewing-nativescript-vue`](https://github.com/rafaelaugustos/typewing/tree/main/packages/nativescript-vue) | Frontend: Vue's syntax and NativeScript's elements                                          |
| [`@rafaelaugusto/typewing-swiftui`](https://github.com/rafaelaugustos/typewing/tree/main/packages/swiftui)                   | Backend: SwiftUI                                                                            |
| [`@rafaelaugusto/typewing`](https://github.com/rafaelaugustos/typewing/tree/main/packages/compiler)                          | The pipeline and the command line                                                           |
| [`@rafaelaugusto/create-typewing`](https://github.com/rafaelaugustos/typewing/tree/main/packages/create-typewing)            | What `npm create @rafaelaugusto/typewing` runs: its questions and what a project is made of |

A frontend never imports a backend, and a test fails when one does. Inside the NativeScript-Vue frontend, Vue's syntax and NativeScript's elements are kept apart too, so that NativeScript with another framework reuses the elements and React Native reuses nothing of NativeScript.

[docs/architecture.md](/architecture) covers the representation, how a component is typed, and how to add an element, a source or a target.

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

## Prior art

[nstudio/nativescript-compiler](https://github.com/nstudio/nativescript-compiler) compiles a whole NativeScript app, `@nativescript/core` included, to Swift and Kotlin with JavaScript's semantics, over UIKit and the Android SDK. Typewing's rule of refusing what it cannot translate faithfully comes from there. The two differ in what they produce: that compiler keeps NativeScript's own views, and Typewing writes SwiftUI.
