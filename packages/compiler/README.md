# @typewing/compiler

[Typewing](https://github.com/rafaelaugustos/typewing) reads a NativeScript-Vue component at build time and writes the SwiftUI view a developer would have written by hand. What it cannot translate faithfully it refuses, with the file and the line.

```sh
npm install --save-dev @typewing/compiler
npx typewing build src/Home.vue --out ios
```

That writes `ios/Home.swift`, and a file for each component that `Home.vue` imports. With `--app` it writes an app instead:

```sh
npx typewing build src/Home.vue --out ios --app Notes                        # Notes.swiftpm, which Xcode opens and runs
npx typewing build src/Home.vue --out macos --app Notes --platform desktop   # a package that swift run runs on a Mac
```

A new project comes with all of that in its scripts:

```sh
npm create typewing@latest
```

What compiles today, and what does not, is in the [guide](https://github.com/rafaelaugustos/typewing#status-and-limits). Typewing is an experiment.
