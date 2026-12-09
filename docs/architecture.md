# Architecture

Typewing is built for several source frameworks and several targets. A source never knows which
target its code is going to, and a target never knows where the code came from. They meet in an
intermediate representation (IR).

```
source files
  │  frontend: one per source framework
  ▼
IR: components with their state, computed values, functions, watchers and view tree, as plain data
  │  backend: one per target
  ▼
target source files
```

With N sources and M targets there are N frontends and M backends to write, not N × M translators.

## Packages

| Package                      | What it holds                                                      | May import         |
| ---------------------------- | ------------------------------------------------------------------ | ------------------ |
| `@typewing/ir`               | The IR, spans, diagnostics, the `Frontend` and `Backend` contracts | nothing            |
| `@typewing/typescript`       | Typed TypeScript lowered to IR, for any frontend written in it     | `ir`               |
| `@typewing/nativescript-vue` | Frontend: NativeScript-Vue components                              | `ir`, `typescript` |
| `@typewing/swiftui`          | Backend: SwiftUI                                                   | `ir`               |
| `@typewing/compiler`         | The pipeline and the command line                                  | all of the above   |

`test/layers.test.ts` fails when a package imports one it may not, and when a new package is not
listed there.

## The IR

`packages/ir/src` is the whole contract between frontends and backends.

- **Plain data.** A module is JSON, with a `version` that changes whenever the shape of the IR
  does. A frontend can be written in another language and hand its module over as a file.
- **Nothing implicit.** A value that changes what is shown is written in the IR. A `stack` carries
  its `spacing`, because a NativeScript `StackLayout` has none and a SwiftUI `VStack` has some by
  default.
- **Typed.** Every expression carries its type. JavaScript's one number type is already split into
  `integer` and `double` (see [Numbers](#numbers)), so a backend only spells what it is given.
- **A closed set of views.** `View` is a union. A backend that does not handle a new kind does not
  compile. The same holds for statements and expressions.
- **Conditions and repetitions are views.** A `when` shows one of two lists of views, and an `each`
  shows its children once per element of an array. An `else if` is a `when` alone in an `else`.
- **Three kinds of names.** An expression reads `state`, a `computed` value or a `local`. A local is
  bound by what surrounds the expression: the item and the position of an `each`, the new and the
  previous value of a watcher. Only state is assigned.
- **Identity is said.** An `each` carries the `key` that tells its elements apart between updates,
  as an expression over its locals. Without one, they are told apart by position.
- **Located.** Components, state, functions, statements and views carry the span of the source they
  came from.

## Refusals

Typewing translates a subset. For everything outside it, the build stops at the construct with its
file, line and column. It never writes code that behaves differently from the source.

- A frontend throws a `Refusal` where it meets the construct. `recover` catches it at the nearest
  statement, declaration or attribute, so one build reports every refusal of a component.
- A component with a refusal is left out of the module.
- A backend records what it cannot spell in its `Site` and writes no files when it recorded
  anything.

A diagnostic has a stable `code` (`unsupported-directive`, `unknown-element`), a message and a span.

## A frontend

`@typewing/nativescript-vue` has two halves that do not import each other:

- `src/vue/` is the syntax: single-file components, `ref`, `computed`, `watch`, templates and their
  directives. It ends in a tree of nodes (`src/element.ts`): tags with their attributes as IR
  expressions and their events as IR statements, and the `when` and `each` that `v-if` and `v-for`
  become around them.
- `src/elements/` is the vocabulary: what `StackLayout`, `Label` and `Button` mean. Each definition
  reads an `Element` through an `ElementReader` and returns an IR view. Whatever the definition did
  not read is refused, so an attribute Typewing does not know is never dropped silently. A `when`
  and an `each` already mean what they say, and only their children are resolved.

NativeScript with React shares the vocabulary and replaces the syntax. React Native shares that
syntax and replaces the vocabulary.

### How a component is typed

The template is read twice. `src/vue/template-tree.ts` reads its structure first, with no types:
which elements there are, which `v-if`, `v-else-if` and `v-else` form one chain, what each `v-for`
names. What is wrong or unsupported in the structure is reported there.

The TypeScript checker has to see template expressions too. `src/vue/virtual.ts` writes one
TypeScript module per component: the script as written, then each template expression inside a
function where the script's names are unwrapped as a template unwraps them. A `v-for` is a loop in
that function, so the checker gives its item and its position their types, and what is inside the
`v-for` sees them. Every piece copied from the `.vue` file is recorded, so a node of the virtual
module maps back to its line in the file. Type errors are reported as refusals.

`@typewing/typescript` lowers the nodes. It does not know Vue: the frontend gives it `Bindings`,
which say which nodes read state or a computed value (`count.value` in the script, `count` in the
template) and which name a function. Locals are declared by whoever lowers the construct that binds
them, and are found again by their TypeScript symbol, so a name that hides another is never
confused with it.

A condition has to be a boolean. JavaScript asks any value whether it is truthy, and the answer for
a number, a string or an array is a rule of its own each time, so `lowerCondition` refuses and
leaves the comparison to be written.

The package uses the TypeScript 6 compiler API. TypeScript 7 does not offer `createProgram` and the
checker to JavaScript, so the version is pinned until its own API is stable.

### Numbers

`narrowIntegers` runs on the IR once a component is lowered. A number starts as a `double`. A state
or a computed value becomes an `integer` when every value it is given is one: its initial value,
each value assigned to it, each element pushed onto it. An array is narrowed by its elements, and
the item of an `each` follows its array. A length and a position are integers from the start.

One name depends on another, as when a state is assigned a computed value, so the pass starts from
the guess that every number is an integer, rewrites the component, drops the names that the rewrite
refuted and starts again until none is. Where an integer meets a double, the pass inserts a
conversion, also inside a comparison.

## A backend

`@typewing/swiftui` walks the IR and writes Swift, one file per component. `src/emit/` has one
module per IR family (component, view, statement, expression, watcher); `src/swift.ts` holds what
is about Swift itself: names, keywords, literals, escaping.

A computed value is a computed property, a `when` is an `if` in the view builder, an `each` is a
`ForEach` and a watcher is an `onChange` on the root view. Where the IR is more general than
SwiftUI, the backend refuses: a `key` that is neither the item nor its position has no key path to
become.

## Tests

- `fixtures/<name>/` is one app at every stage: `nativescript-vue/` holds the source, `ir.json` the
  module, `swiftui/` the output. The frontend is tested from source to `ir.json`, the backend from
  `ir.json` to Swift, and the compiler from source to Swift. A second frontend adds its own source
  folder next to the first, and a second backend its own output folder.
- `packages/*/test/refusals/` holds a source file per family of refusals, each with the report it
  must produce.
- On a Mac with Xcode, the expected Swift of every fixture is type-checked with `swiftc`.

`npx vitest run -u` rewrites the expected files after an intended change. A new fixture takes two
runs: the first writes `ir.json`, the second the output that is read from it.

## Adding things

**A statement, an expression or a view.** Add it to `packages/ir/src` and change `IR_VERSION`. The
compiler then points at every place that has to handle it: `narrowIntegers` and each backend.

**An element.** Add a definition under `packages/nativescript-vue/src/elements/`, register it in
`index.ts`, and extend a fixture. If no IR view fits, add one to `packages/ir/src/view.ts` first;
the compiler then points at each backend that has to handle it.

**A source framework.** Add a package that exports a `Frontend`. Use `@typewing/typescript` if the
source is TypeScript. List the package in `test/layers.test.ts`.

**A target.** Add a package that exports a `Backend` and imports only `@typewing/ir`.
