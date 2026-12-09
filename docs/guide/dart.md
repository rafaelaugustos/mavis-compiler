# Writing components in Dart

Typewing compiles Dart classes into SwiftUI for iOS and macOS and Compose for Android and desktop. The Dart SDK runs the compiler on your development machine. The generated apps use their platform UI directly.

```dart
import 'package:typewing/typewing.dart';

class Counter extends Component {
  int count = 0;

  @override
  View build() => Column(children: [
    Text('Count: $count'),
    Button('Increment', onClick: () => count++),
  ]);
}
```

## Try the Expenses app

Install Node.js 22+ and the Dart SDK 3.10 or later in the 3.x series. Run these commands from the repository root.

```sh
npm ci
npm run build
dart pub get
node packages/compiler/dist/cli.js build examples/expenses/dart/expenses.dart --app Expenses --target compose --out out/android
```

Use `--target swiftui` for an Apple project, and add `--platform desktop` to either target for its desktop host. The compiler infers Dart from the entry filename and follows its imports. The complete screen and its row are in the [Expenses example](https://github.com/rafaelaugustos/typewing/tree/main/examples/expenses/dart).

The local creator can scaffold the four destinations together.

```sh
node packages/create-typewing/dist/cli.js notes --framework dart --platforms mobile,android,desktop,compose-desktop --no-install --yes
```

The starter includes `lib/app.dart`, a task row, a model, stylesheets and a `pubspec.yaml`. Install the matching Typewing npm packages before running `dart pub get` in the project. Pub resolves `package:typewing` from `node_modules/@rafaelaugusto/typewing-dart`. With `--install`, the creator runs the package manager and then Pub. After setup, `npm run build` generates all selected projects, and `dart analyze lib` checks the authored app.

## From Dart to native UI

| Dart source                                       | Native behavior                                                                                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| An initialized component field                    | Local state. An event can assign a new value or update a model field.                                                                        |
| A getter                                          | A value derived from current state or props.                                                                                                 |
| A required, final constructor field               | A prop supplied by the parent. A `void Function(...)` field named `onSave` defines the `save` event.                                         |
| `Input(value: title, onChange: (v) => title = v)` | Controlled text input. `Toggle` uses `checked` and `onChange`.                                                                               |
| Collection `if` and `for` inside `children`       | Conditional and repeated views. Use `key: item.id` on the repeated child for stable identity. Use `list.indexed` to bind the index and item. |
| `@Stylesheet('screen.css')` and `className`       | Component-scoped rules from a relative CSS file. `Style(...)` supplies inline properties.                                                    |
| `observe()`                                       | Register `watch`, `watchPair`, `watchAll` or `watchEffect`. An immediate single-source watcher uses `_` for its previous value.              |

A component file declares one concrete `Component` with a `build` method returning a view. Plain model classes can live alongside it or in an imported relative Dart file. Model constructors initialize required named fields. Component names come from the class declaration, so filenames can use Dart's `snake_case` convention.

The value types are `bool`, `String`, `int`, `double`, lists and plain models. Collections support literals, spreads, `where`, `map`, `fold`, `any`, `every`, searches and append. Materialize derived lists with `toList()`. Use `range` for a one-based range and `mapIndexed` for an indexed mapping. Typewing's `parseNumber`, `fixed`, `numberText` and rounding helpers use the same numeric conventions as its other frontends.

The compiler reports Dart static errors and unsupported constructs at the source location. Flutter widgets, async methods, arbitrary package imports, nullable state and custom constructor logic are outside the supported subset.

The [navigation example](/guide/screens#opening-a-detail-screen) shows how to bind a path, pass a typed ID to a detail screen and return with Back.
