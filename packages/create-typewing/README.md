# @rafaelaugusto/create-typewing

Starts a project that [Typewing](https://typewing.rafaelaugusto.dev) compiles to SwiftUI.

```sh
npm create @rafaelaugusto/typewing@latest
```

It asks what the project is called, where it runs (an iPhone and an iPad, a Mac, or both) and what it is written in, which today is Vue with NativeScript-Vue. Then:

```sh
cd my-app
npm install
npm run ios   # writes the app into ios/ and opens it in Xcode
npm run mac   # writes the app into macos/ and runs it on this Mac
```

`pnpm create @rafaelaugusto/typewing`, `yarn create @rafaelaugusto/typewing` and `bunx @rafaelaugusto/create-typewing` do the same, and the project is then run with the one that made it.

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

It needs Node.js 22 or later, and Xcode to run what the project writes.
