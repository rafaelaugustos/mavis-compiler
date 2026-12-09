# @rafaelaugusto/create-typewing

The creator's platform picker accepts any combination of the four destinations. On the command line, pass a comma-separated list to `--platforms`. The default is iOS.

| Destination                   | `--platforms` value | Run script        |
| ----------------------------- | ------------------- | ----------------- |
| iOS (SwiftUI)                 | `mobile`            | `npm run ios`     |
| Android (Jetpack Compose)     | `android`           | `npm run android` |
| macOS (SwiftUI)               | `desktop`           | `npm run mac`     |
| Desktop JVM (Compose Desktop) | `compose-desktop`   | `npm run desktop` |

From a built checkout, choose Vue or React independently of the destinations.

```sh
# Vue for iOS and Android
node packages/create-typewing/dist/cli.js phone-app --platforms mobile,android --yes --no-install

# React for all four destinations
node packages/create-typewing/dist/cli.js my-app --framework react --platforms mobile,android,desktop,compose-desktop --yes --no-install
```

In the starter, `npm run build` generates a native project for each selected destination. Each run script launches its own platform. A direct `typewing build` invocation generates one target and platform combination.

The starter contains `App`, `TaskRow`, shared TypeScript models and a run script for each selected platform. Vue is the default and uses `.vue` files. React uses `.tsx` files and component stylesheets. The generated manifest references the creator’s release series. The checked-in Expenses example runs directly with the local compiler.

The creator accepts `--framework vue` or `--framework react`. It supports npm, pnpm, yarn or bun. Pass `--yes` for defaults and `--dry-run` to inspect the file list. The [quick start](https://typewing.rafaelaugusto.dev/guide/quick-start) explains the run scripts.
