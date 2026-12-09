---
title: 'Quick start'
description: 'Build a SwiftUI view from a NativeScript-Vue component, and then an app that Xcode opens.'
---

# Quick start

Typewing is not on npm yet. It needs Node.js 22 or later, and Xcode to run what it writes.

```sh
git clone https://github.com/rafaelaugustos/typewing.git
cd typewing
npm install
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/nativescript-vue/Counter.vue --out out
```

That writes `out/Counter.swift`, which can be added to any SwiftUI target. `build` takes one or more `.vue` files, follows their imports of other components, and writes one Swift file per component into the `--out` directory.

## An app instead

With `--app` it writes [an app](/guide/app) instead:

```sh
cd examples/expenses
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out ios --app Expenses
open ios/Expenses.swiftpm
```

[examples/expenses](/guide/example) is a list of expenses with a form, a filter and two totals, on one screen with a bar and glass.

## Next

- [An app that runs](/guide/app) says what is in the package and what it opens on.
- [Views and state](/guide/views) is the table of what becomes what.
- [Refusals](/guide/refusals) is what happens to code Typewing does not translate.
