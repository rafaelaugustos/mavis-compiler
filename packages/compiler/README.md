# @rafaelaugusto/typewing

Compile Vue SFCs, React TSX or Dart classes with Typewing components to SwiftUI or Compose. The entry point accepts `compile({ root, files, target, platform, app })`. The CLI infers the frontend from the entry extension and follows component and type imports. Each of the commands below also accepts `src/App.tsx` or `lib/app.dart`.

```sh
typewing build src/App.vue --app Notes --out ios
typewing build src/App.vue --app Notes --platform desktop --out macos
typewing build src/App.vue --app Notes --target compose --out android
typewing build src/App.vue --app Notes --target compose --platform desktop --out desktop
```

Omit `--app` to emit sources for an existing native project. A build writes only the files whose contents changed and removes the files its last run generated that it no longer does. A build with errors writes nothing. Add `--watch` to build again each time a source file changes. The [quick start](https://typewing.rafaelaugusto.dev/guide/quick-start) covers the project creator and running the compiler with `pnpm dlx`, and [project layout](https://typewing.rafaelaugusto.dev/guide/project-layout) shows where each file is written.

In a Vue project, reference `@rafaelaugusto/typewing/vue` so the editor completes and checks Typewing elements. See [editor support](https://typewing.rafaelaugusto.dev/guide/editor).
