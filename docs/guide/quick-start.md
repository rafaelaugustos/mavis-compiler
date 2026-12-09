---
title: 'Quick start'
description: 'npm create typewing asks three questions and writes a project that builds into an app for an iPhone or for a Mac.'
---

# Quick start

```sh
npm create @rafaelaugusto/typewing@latest
```

It asks what the project is called, where it runs and what it is written in, and writes it:

```
┌  Typewing: a project that compiles to SwiftUI
│
◇  What is the project called?
│  my-app
│
◇  Where does it run?
│  Mobile, Desktop
│
◇  What is it written in?
│  Vue
│
◇  Install its packages now, with npm?
│  Yes
```

```sh
cd my-app
npm run ios   # writes the app into ios/ and opens it in Xcode
npm run mac   # writes the app into macos/ and runs it on this Mac
```

Mobile is an iPhone and an iPad, and desktop is a Mac: a project runs on one of them or on both. It is written in Vue, with NativeScript-Vue. React and Flutter are in the list as planned, and cannot be chosen yet.

`pnpm create @rafaelaugusto/typewing`, `yarn create @rafaelaugusto/typewing` and `bunx @rafaelaugusto/create-typewing` do the same, and the project is then run with the one that made it. It needs Node.js 22 or later, and Xcode to run what it writes.

## What is in a project

```
my-app/
  package.json     its scripts, the compiler, and NativeScript-Vue for the types
  src/
    App.vue        where the app starts: a screen with a bar, a list, and a field on glass
    TaskRow.vue    one row, which is given an object and says when it is pressed
    models.ts      what a task is, shared by both
  ios/             MyApp.swiftpm, written by `npm run ios`
  macos/           the package MyApp, written by `npm run mac`
```

`ios/` and `macos/` are written again by every build, so they are kept out of git and what is changed there by hand is lost. [An app that runs](/guide/app) says what is in them.

## Without the questions

```sh
npm create @rafaelaugusto/typewing@latest my-app -- --platforms mobile,desktop --no-install
```

| Flag                                     | What it says                                                      |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `--platforms mobile,desktop`             | Where it runs. Mobile, when it is not said                        |
| `--framework vue`                        | What it is written in. React and Flutter are planned, and refused |
| `--package-manager npm\|pnpm\|yarn\|bun` | The one that started the creator, when it is not said             |
| `--install`, `--no-install`              | Install its packages now, or leave that for later                 |
| `--yes`, `-y`                            | Ask nothing: what is not said is as above                         |
| `--dry-run`                              | Show the files and write none                                     |

Where there is nobody to ask, as in CI, it asks nothing and wants the name. A folder that is already there is never written into.

## In a project that is already there

```sh
npm install --save-dev @rafaelaugusto/typewing
npx typewing build src/Home.vue --out ios
```

That writes `ios/Home.swift`, which can be added to any SwiftUI target. `build` takes one or more `.vue` files, follows their imports of other components, and writes one Swift file per component into the `--out` directory. With `--app` it writes [an app](/guide/app) instead, and with `--platform desktop` it writes for a Mac.

## From the repository

```sh
git clone https://github.com/rafaelaugustos/typewing.git
cd typewing
npm install
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/nativescript-vue/Counter.vue --out out
```

That is the compiler as it is on `main`. [examples/expenses](/guide/example) is a list of expenses with a form, a filter and two totals, on one screen with a bar and glass, kept with the apps that are written from it.

## Next

- [An app that runs](/guide/app) says what is in the packages that the scripts write.
- [Views and state](/guide/views) is the table of what becomes what.
- [Refusals](/guide/refusals) is what happens to code Typewing does not translate.
