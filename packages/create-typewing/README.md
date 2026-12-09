# @rafaelaugusto/create-typewing

The creator's platform picker accepts any combination of the four destinations. On the command line, pass a comma-separated list to `--platforms`. The default is iOS.

| Destination                   | `--platforms` value | Run script        |
| ----------------------------- | ------------------- | ----------------- |
| iOS (SwiftUI)                 | `mobile`            | `npm run ios`     |
| Android (Jetpack Compose)     | `android`           | `npm run android` |
| macOS (SwiftUI)               | `desktop`           | `npm run mac`     |
| Desktop JVM (Compose Desktop) | `compose-desktop`   | `npm run desktop` |

From a built checkout, choose Vue, React or Dart independently of the destinations.

```sh
# Vue for iOS and Android
node packages/create-typewing/dist/cli.js phone-app --platforms mobile,android --yes --no-install

# React for all four destinations
node packages/create-typewing/dist/cli.js my-app --framework react --platforms mobile,android,desktop,compose-desktop --yes --no-install

# Dart for all four destinations
node packages/create-typewing/dist/cli.js notes --framework dart --platforms mobile,android,desktop,compose-desktop --yes --no-install
```

In the starter, `npm run build` generates a native project for each selected destination. Each run script launches its own platform. A direct `typewing build` invocation generates one target and platform combination.

The starter contains `App`, `TaskRow`, a typed model and a run script for each selected platform. Vue is the default and uses `.vue` files. React uses `.tsx` files. Dart uses `lib/app.dart` and requires the Dart SDK. Run `dart pub get` after installing the npm packages. The generated manifest references the creator’s release series. The checked-in Expenses example runs directly with the local compiler.

The creator accepts `--framework vue` or `--framework react`. It supports npm, pnpm, yarn or bun. Pass `--yes` for defaults and `--dry-run` to inspect the file list. The [quick start](https://typewing.rafaelaugusto.dev/guide/quick-start) explains the run scripts.
