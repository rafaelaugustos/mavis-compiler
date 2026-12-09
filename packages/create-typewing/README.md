# @rafaelaugusto/create-typewing

The creator's platform picker accepts any combination of the four destinations. On the command line, pass a comma-separated list to `--platforms`. The default is iOS.

| Destination                   | `--platforms` value | Run script        |
| ----------------------------- | ------------------- | ----------------- |
| iOS (SwiftUI)                 | `mobile`            | `npm run ios`     |
| Android (Jetpack Compose)     | `android`           | `npm run android` |
| macOS (SwiftUI)               | `desktop`           | `npm run mac`     |
| Desktop JVM (Compose Desktop) | `compose-desktop`   | `npm run desktop` |

From the repository root, after `npm run build`, either example creates a Vue starter:

```sh
# iOS and Android
node packages/create-typewing/dist/cli.js phone-app --platforms mobile,android --yes --no-install

# All four destinations
node packages/create-typewing/dist/cli.js my-app --platforms mobile,android,desktop,compose-desktop --yes --no-install
```

In the starter, `npm run build` generates a native project for each selected destination. Each run script launches its own platform. A direct `typewing build` invocation generates one target and platform combination.

The starter includes `src/App.vue`, `src/TaskRow.vue`, `src/models.ts`, a TypeScript config and one run script per selected platform. It pins the compiler's release series in `package.json`. Install the matching packages for that version before running the starter. The checked-in Expenses example above uses the local compiler directly.

The creator accepts `--framework vue` and npm, pnpm, yarn or bun. Pass `--yes` for defaults and `--dry-run` to inspect the file list. The [quick start](https://typewing.rafaelaugusto.dev/guide/quick-start) explains the run scripts.
