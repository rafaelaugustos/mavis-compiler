# @rafaelaugusto/create-typewing

The project creator in this checkout offers Vue and a choice of iOS, macOS, Android and Compose Desktop. To inspect a starter before the packages in this checkout are published, run the local creator from the repository root:

```sh
node packages/create-typewing/dist/cli.js my-app --platforms mobile,desktop,android,compose-desktop --no-install
```

The starter includes `src/App.vue`, `src/TaskRow.vue`, `src/models.ts`, a TypeScript config and one run script per selected platform. It pins the compiler's release series in `package.json`. Install the matching packages for that version before running the starter. The checked-in Expenses example above uses the local compiler directly.

The creator accepts `--framework vue` and npm, pnpm, yarn or bun. Pass `--yes` for defaults and `--dry-run` to inspect the file list. The [quick start](https://typewing.rafaelaugusto.dev/guide/quick-start) explains the run scripts.
