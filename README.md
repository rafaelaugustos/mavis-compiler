<p align="center">
  <img src=".github/assets/logo.png" alt="Typewing" width="260">
</p>

<h1 align="center">Typewing</h1>

<p align="center">
  Compile Vue components to SwiftUI for iOS and macOS, and Compose for Android and desktop.
</p>

<p align="center">
  <a href="https://typewing.rafaelaugusto.dev"><b>Documentation</b></a> ·
  <a href="https://typewing.rafaelaugusto.dev/guide/quick-start">Quick start</a> ·
  <a href="https://typewing.rafaelaugusto.dev/guide/example">The example app</a> ·
  <a href="https://typewing.rafaelaugusto.dev/guide/status">Status and limits</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-experimental-e8604c" alt="Status: experimental">
  <a href="https://www.npmjs.com/package/@rafaelaugusto/typewing"><img src="https://img.shields.io/npm/v/@rafaelaugusto/typewing?color=cb3837" alt="npm version"></a>
  <img src="https://img.shields.io/badge/source-Vue-3b6fd4" alt="Source: Vue">
  <img src="https://img.shields.io/badge/targets-SwiftUI%20%2B%20Compose-2f9e6b" alt="SwiftUI and Compose">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-f2b84b" alt="MIT license"></a>
</p>

<table>
<tr>
<th>Counter.vue</th>
<th>Counter.swift</th>
</tr>
<tr>
<td>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)

function increment() {
  count.value++
}
</script>

<template>
  <Column>
    <Text>Count: {{ count }}</Text>
    <Button @click="increment">Increment</Button>
  </Column>
</template>
```

</td>
<td>

```swift
import SwiftUI

struct Counter: View {
    @State private var count: Int = 0

    var body: some View {
        VStack(spacing: 0) {
            Text(verbatim: "Count: \(count)")
            Button {
                increment()
            } label: {
                Text(verbatim: "Increment")
            }
        }
    }

    private func increment() {
        count += 1
    }
}
```

</td>
</tr>
</table>

Typewing compiles Vue single-file components into SwiftUI and Kotlin Compose. Write the screen in Vue with TypeScript, run the compiler, then build the generated project with Xcode or Gradle. The app executes native code. Vue supplies the authoring syntax and types at build time.

Typewing owns the UI vocabulary. A `Column` lays out views vertically, `Text` displays content, and `Button` accepts a click handler. The Vue frontend resolves these tags, directives and expressions into a typed intermediate representation (IR). Both backends read that same module. A future React frontend can share the component definitions.

## Features

- [Readable SwiftUI](#what-you-write-and-what-you-get): one `View` per component, with the names you gave your state and functions.
- [Conditions and lists](#conditions-and-lists): `v-if`, `v-else`, `v-show` and `v-for` become `if`, `else` and `ForEach`.
- [Objects and functions](#objects-and-functions): an interface becomes an observable class, and a function keeps its parameters and its result.
- [Variables and arrays](#variables-and-arrays): `const` and `let`, and the methods a list lives on, from `filter`, `map` and `reduce` to `splice`.
- [Components](#components): props become constants of the view, events become closures, and an import becomes a view inside another.
- [Inputs](#inputs): `v-model` on an `Input` or a `Toggle` becomes a binding.
- [Layout and style](#layout-and-style): Typewing layouts and scoped CSS compile to native modifiers.
- [Screens and glass](#screens-and-glass): a `Page` and its `ActionBar` become a navigation bar with its title and buttons, and Liquid Glass comes with a fallback.
- [An app that runs](#an-app-that-runs): `--app` writes a package that Xcode opens as an app for an iPhone and an iPad, or one that runs on a Mac, with no project file to keep.
- [Computed values, watchers and effects](#computed-values-watchers-and-effects): `computed` becomes a computed property, `watch` and `watchEffect` become `onChange`.
- [Checked by TypeScript](#type-checking): the script and the template, with errors reported at their line in the `.vue` file.
- [Refusals instead of guesses](#refusals): what cannot be translated is named, with its file, line and column.
- [`Int` where the code allows it](#numbers): a number that only ever holds integers is not held as a `Double`.
- [Text exactly as written](#text): no localization lookup, Markdown or number formatting added on the way.
- [Strings and numbers as JavaScript has them](#strings-and-numbers): `trim`, `includes`, `Number()`, `toFixed` and `Math.round` give in Swift what they give in JavaScript.
- [Sources and targets apart](#how-it-works): one representation between them, as plain data.
- [Swift that compiles](#development): the expected output of every fixture is type-checked with `swiftc` in the test suite.

## Quick start

Use Node.js 22 or later. From this checkout, build the compiler and try both targets on a component:

```sh
npm ci
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target swiftui --out out/swift
node packages/compiler/dist/cli.js build fixtures/counter/vue/Counter.vue --target compose --out out/kotlin
```

For a runnable app, the compiler follows the root component's imports and generates its host project. The same source works for all four:

```sh
cd examples/expenses
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --out ios
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --platform desktop --out macos
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --target compose --out android
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --app Expenses --target compose --platform desktop --out desktop
```

| Host            | Run from `examples/expenses`                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| iOS 17+         | `open ios/Expenses.swiftpm` and run in Xcode                                                            |
| macOS 14+       | `swift run --package-path macos/Expenses`                                                               |
| Android         | `cd android/Expenses && ./gradlew assembleDebug` to build the APK, or open the folder in Android Studio |
| Compose Desktop | `cd desktop/Expenses && ./gradlew run`                                                                  |

Compose projects need JDK 17 and a first Gradle dependency download. Android builds also need Android SDK 36.

### Create a project

The project creator in this checkout offers Vue and a choice of iOS, macOS, Android and Compose Desktop. To inspect a starter before the packages in this checkout are published, run the local creator from the repository root:

```sh
node packages/create-typewing/dist/cli.js my-app --platforms mobile,desktop,android,compose-desktop --no-install
```

The starter includes `src/App.vue`, `src/TaskRow.vue`, `src/models.ts`, a TypeScript config and one run script per selected platform. It pins the compiler's release series in `package.json`. Install the matching packages for that version before running the starter. The checked-in Expenses example above uses the local compiler directly.

## What you write and what you get

| Vue                                                      | SwiftUI                                                   |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `const count = ref(0)`                                   | `@State private var count: Int = 0`                       |
| `const title = ref('Scoreboard')`                        | `@State private var title: String = "Scoreboard"`         |
| `function increment() { count.value++ }`                 | `private func increment() { count += 1 }`                 |
| `const reset = () => { home.value = 0 }`                 | `private func reset() { home = 0 }`                       |
| `<Stack>`                                                | `VStack(spacing: 0) { … }`                                |
| `<Stack axis="horizontal">`                              | `HStack(spacing: 0) { … }`                                |
| `<Text :text="title" />`                                 | `Text(verbatim: title)`                                   |
| ``<Text :text="`Count: ${count}`" />``                   | `Text(verbatim: "Count: \(count)")`                       |
| `<Text :text="'Total: ' + (home + away)" />`             | `Text(verbatim: "Total: \(home + away)")`                 |
| `<Button text="Reset" @click="reset" />`                 | `Button { reset() } label: { Text(verbatim: "Reset") }`   |
| `@click="home++"`                                        | `home += 1`                                               |
| `const names = ref<string[]>([])`                        | `@State private var names: [String] = []`                 |
| `names.value.push(name)`                                 | `names.append(name)`                                      |
| `names.value.length`                                     | `names.count`                                             |
| `const isFull = computed(() => left.value === 0)`        | `private var isFull: Bool { left == 0 }`                  |
| `watch(score, (value, previous) => { … })`               | `.onChange(of: score) { previous, value in … }`           |
| `if (count.value > 9) { … } else { … }`                  | `if count > 9 { … } else { … }`                           |
| `ready && !busy ? 'Go' : 'Wait'`                         | `ready && !busy ? "Go" : "Wait"`                          |
| `<Text v-if="isFull" … />`, `v-else-if`, `v-else`        | `if isFull { … } else if … { … } else { … }`              |
| `<Text v-for="name in names" :key="name" … />`           | `ForEach(names, id: \.self) { name in … }`                |
| `<Text v-for="todo in todos" :key="todo.id" … />`        | `ForEach(todos, id: \.id) { todo in … }`                  |
| `<Text v-for="row in rows" … />`, `rows` a number        | `ForEach(1..<rows + 1, id: \.self) { row in … }`          |
| `<Text v-show="saved" … />`                              | `if saved { … }`                                          |
| `interface Todo { id: number; title: string }`           | `@Observable final class Todo { … }`                      |
| `todos.value.push({ id: 1, title: 'Milk' })`             | `todos.append(Todo(id: 1, title: "Milk"))`                |
| `function toggle(todo: Todo) { … }`                      | `private func toggle(_ todo: Todo) { … }`                 |
| `function label(count: number): string { … }`            | `private func label(_ count: Int) -> String { … }`        |
| `const title = draft.value`                              | `let title = draft`                                       |
| `let sum = 0`, given another value later                 | `var sum = 0`                                             |
| `todos.value.filter((todo) => !todo.done)`               | `todos.filter { todo in !todo.done }`                     |
| `items.value.map((item, index) => …)`                    | `items.enumerated().map { index, item in … }`             |
| `todos.value.some((todo) => todo.done)`                  | `todos.contains { todo in todo.done }`                    |
| `items.value.every((item) => item.left === 0)`           | `items.allSatisfy { item in item.left == 0 }`             |
| `items.value.reduce((sum, item) => sum + item.price, 0)` | `items.reduce(0) { sum, item in sum + item.price }`       |
| `coupons.value.includes(code)`                           | `coupons.contains(code)`                                  |
| `todos.value.indexOf(todo)`                              | `todos.firstIndex { $0 === todo } ?? -1`                  |
| `[...items.value, item]`                                 | `items + [item]`                                          |
| `todos.value.splice(index, 1)`                           | `todos.remove(from: index, count: 1)`                     |
| `defineProps<{ title: string }>()`                       | `let title: String`                                       |
| `defineEmits<{ change: [value: number] }>()`             | `var onChange: (Int) -> Void = { _ in }`                  |
| `emit('change', props.value + 1)`                        | `onChange(value + 1)`                                     |
| `<Row :title="name" @change="total = $event" />`         | `Row(title: name, onChange: { value in total = value })`  |
| `<Input v-model="draft" placeholder="Name" />`           | `TextField(text: $draft) { Text(verbatim: "Name") }`      |
| `<Toggle v-model="form.newsletter" />`                   | `Toggle(isOn: $form.newsletter) {}.labelsHidden()`        |
| `<Navigation><Screen>…</Screen></Navigation>`            | `NavigationStack { … }`                                   |
| `<Toolbar title="Journal" />`                            | `.navigationTitle(Text(verbatim: "Journal"))`             |
| `<Action action="close" @click="close" />`               | `ToolbarItem(placement: .topBarLeading) { Button { … } }` |
| `<Scroll>`                                               | `ScrollView { … }`                                        |
| `<Icon name="star" />`                                   | `Image(systemName: "star.fill")`                          |
| `<Glass>`                                                | `.glass()`, Liquid Glass from iOS 26                      |
| `watchEffect(() => { total.value = a.value })`           | `.onChange(of: a, initial: true) { total = a }`           |
| `watch([a, b], () => { … })`                             | `.onChange(of: [a, b] as [AnyHashable]) { … }`            |

Sizing and placement are resolved from the Typewing layout. See [Layout and style](#layout-and-style). [`fixtures/`](./fixtures) holds complete components with the Swift each one produces.

## Conditions and lists

`v-if`, `v-else-if` and `v-else` become one `if`, and `v-for` becomes a `ForEach`. Each of them also goes on a `<template>` that wraps several elements.

```vue
<Text v-if="isEmpty" text="Nobody yet" />
<template v-else>
  <Text :text="`${count} invited`" />
  <Text v-for="(guest, index) in guests" :key="index" :text="`${index + 1}. ${guest}`" />
</template>
<Stack v-for="name in waiting" :key="name" axis="horizontal">
  <Text :text="name" />
  <Button text="Seat" @click="guests.push(name)" />
</Stack>
```

```swift
if isEmpty {
    Text(verbatim: "Nobody yet")
} else {
    Text(verbatim: "\(count) invited")
    ForEach(Array(guests.enumerated()), id: \.offset) { index, guest in
        Text(verbatim: "\(index + 1). \(guest)")
    }
}
ForEach(waiting, id: \.self) { name in
    HStack(spacing: 0) {
        Text(verbatim: name)
        Button {
            guests.append(name)
        } label: {
            Text(verbatim: "Seat")
        }
    }
}
```

Vue tells the elements of a list apart by their `:key`, and by their position when there is none. `ForEach` is given the same identity: `id: \.self` when the key is the item, `id: \.id` when it is a field of the item, and the position otherwise. Any other key is refused for now.

`v-for` also takes a number, and goes over the whole numbers from 1 to it, as Vue does:

```vue
<Button v-for="star in stars" :key="star" :text="symbol(star)" @click="rate(star)" />
```

```swift
ForEach(1..<stars + 1, id: \.self) { star in
    Button {
        rate(star)
    } label: {
        Text(verbatim: symbol(star))
    }
}
```

Typewing removes a view from layout while its `v-show` expression is false. Both backends emit a conditional for it.

A condition has to be a boolean. JavaScript also takes a number, a string or an array there, and Typewing does not guess what was meant:

```vue
<Text v-if="items.length" :text="`${items.length} items`" />
<Text v-if="note" :text="note" />
```

```
src/Cart.vue:10:18: error: A condition has to be a boolean for now, and this is a number [unsupported-condition]
src/Cart.vue:11:18: error: A condition has to be a boolean for now, and this is a string [unsupported-condition]
```

Written as `items.length > 0` and `note !== ''`, both compile.

## Objects and functions

An `interface`, or a `type` written as an object, becomes a class nested in the view. A function keeps its parameters and its result:

```ts
interface Todo {
  id: number
  title: string
  done: boolean
}

const todos = ref<Todo[]>([])
const finished = ref(0)

function toggle(todo: Todo) {
  todo.done = !todo.done
  finished.value += todo.done ? 1 : -1
}

function summary(count: number): string {
  if (count === 0) return 'All done'
  return count === 1 ? '1 task left' : `${count} tasks left`
}
```

```swift
@Observable
final class Todo {
    var id: Int
    var title: String
    var done: Bool

    init(id: Int, title: String, done: Bool) {
        self.id = id
        self.title = title
        self.done = done
    }
}

@State private var todos: [Todo] = []
@State private var finished: Int = 0

private func toggle(_ todo: Todo) {
    todo.done = !todo.done
    finished += todo.done ? 1 : -1
}

private func summary(_ count: Int) -> String {
    if count == 0 {
        return "All done"
    }
    return count == 1 ? "1 task left" : "\(count) tasks left"
}
```

It is a class and not a struct because a JavaScript object is shared by whatever holds it: `toggle` changes the todo that the list holds, not a copy. It is `@Observable` so that a view that read `todo.done` is drawn again when it changes, which is what a `ref` gives an object in Vue. `ref({ name: '' })` with no type written gets a class named after the ref.

TypeScript takes an object for any type that asks for no more than it has. A class is only taken as itself, so an object of one interface where another is expected is refused. So are optional fields, methods, and an interface that extends another.

An interface that several components use goes in a `.ts` file that they import, and becomes a Swift file of its own:

```ts
// models.ts
export interface Message {
  id: number
  subject: string
  isRead: boolean
}
```

```vue
<script setup lang="ts">
import type { Message } from './models'

const props = defineProps<{ message: Message }>()
const emit = defineEmits<{ archive: [message: Message] }>()
</script>

<template>
  <Stack axis="horizontal">
    <Text :text="message.subject" />
    <Toggle v-model="message.isRead" />
    <Button text="Archive" @click="emit('archive', message)" />
  </Stack>
</template>
```

```swift
// Message.swift
@Observable
final class Message {
    var id: Int
    var subject: String
    var isRead: Bool
}

// InboxRow.swift
struct InboxRow: View {
    let message: Message
    var onArchive: (Message) -> Void = { _ in }

    var body: some View {
        HStack(spacing: 0) {
            Text(verbatim: message.subject)
            Toggle(isOn: Bindable(message).isRead) {}
                .labelsHidden()
            Button {
                onArchive(message)
            } label: {
                Text(verbatim: "Archive")
            }
        }
    }
}
```

The row holds the same message as the list that gave it, so the switch changes the message that the list counts. Only the interfaces that a component uses are read from the file: whatever else it holds is left alone, and importing a value from it is refused for now. An interface declared in a component stays that component's own, and an object of it cannot be a prop.

## Variables and arrays

A `const` or a `let` inside a function becomes a `let`, or a `var` when it is given another value later. The array methods that a list lives on become the ones Swift has:

```ts
const visible = computed(() => todos.value.filter((todo) => !(hideDone.value && todo.done)))

function add() {
  const title = draft.value
  if (title === '') return
  todos.value.push({ id: nextId.value, title, done: false })
  nextId.value++
  draft.value = ''
}

function remove(todo: Todo) {
  const index = todos.value.indexOf(todo)
  if (index !== -1) todos.value.splice(index, 1)
}

function clearDone() {
  todos.value = todos.value.filter((todo) => !todo.done)
}
```

```swift
private var visible: [Todo] {
    todos.filter { todo in !(hideDone && todo.done) }
}

private func add() {
    let title = draft
    if title == "" {
        return
    }
    todos.append(Todo(id: nextId, title: title, done: false))
    nextId += 1
    draft = ""
}

private func remove(_ todo: Todo) {
    let index = todos.firstIndex { $0 === todo } ?? -1
    if index != -1 {
        todos.remove(from: index, count: 1)
    }
}

private func clearDone() {
    todos = todos.filter { todo in !todo.done }
}
```

`filter`, `map`, `some`, `every` and `findIndex` take a function written in place that returns one expression. It may ask for the position as well as the element. A position that is not found is -1, as in JavaScript, and an object is looked for by which object it is.

`reduce` takes such a function, which names what the elements before came to and the element, and the value to start from. It comes to a number, a string or a boolean:

```ts
const total = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
```

```swift
private var total: Int {
    items.reduce(0) { sum, item in sum + item.price * item.quantity }
}
```

The sum is an `Int` when it starts from a whole number and every step gives one, and a `Double` otherwise, written `reduce(0.0)`. Without a value to start from, `reduce` throws on an empty array in JavaScript, so it is asked for one.

`splice(start, count)` takes elements out as JavaScript does: a start below zero counts from the end, and a start or a count past the end takes out what there is. Swift's own `remove(at:)` stops the app there, so a file that uses `splice` ends with a small extension of `Array`, private to that file, where `remove(from:count:)` comes from.

An array is shared in JavaScript, and a value of its own in Swift. The two only differ once an array is changed in place, so a component that calls `push` or `splice` cannot also store an array that something else already holds:

```ts
names.value.push('Bia')
backup.value = names.value
```

```
src/Guests.vue:9:3: error: An array that is already held somewhere else would be shared by both, which is not supported yet: write a new one, as in [...array] [unsupported-sharing]
```

What `filter`, `map` or a spread gives is a new array, so it is stored freely. So is the array of a variable that made it and is not read again once it is stored.

A computed value, the template and the function given to an array method are only read, and SwiftUI reads them as often as it sees fit. A function they call cannot change state:

```ts
const fresh = computed(() => sizes.value.map((size) => size + bump()))
```

```
src/Sizes.vue:15:7: error: bump changes state, so it cannot be called where a value is only read [unsupported-call]
```

## Components

A component shows another one by importing its file. What it gives it are props, and what it hears back are events:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  position: number
  title: string
  done: boolean
}>()
const emit = defineEmits<{
  toggle: [done: boolean]
  rename: [title: string]
  remove: []
}>()

const isEditing = ref(false)
const draft = ref('')

function save() {
  isEditing.value = false
  if (draft.value !== props.title) emit('rename', draft.value)
}
</script>
```

```swift
struct ChecklistItem: View {
    let position: Int
    let title: String
    let done: Bool
    var onToggle: (Bool) -> Void = { _ in }
    var onRename: (String) -> Void = { _ in }
    var onRemove: () -> Void = {}

    @State private var isEditing: Bool = false
    @State private var draft: String = ""

    private func save() {
        isEditing = false
        if draft != title {
            onRename(draft)
        }
    }
}
```

A prop is a constant of the view. An event is a closure that does nothing until one is given, as an event that nobody listens to. The component that imports `ChecklistItem.vue` gives both:

```vue
<ChecklistItem
  v-for="(item, index) in items"
  :key="item.id"
  :position="index + 1"
  :title="item.title"
  :done="item.done"
  @toggle="item.done = $event"
  @rename="(title) => rename(item, title)"
  @remove="remove(item)"
/>
```

```swift
ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
    ChecklistItem(
        position: index + 1,
        title: item.title,
        done: item.done,
        onToggle: { done in
            item.done = done
        },
        onRename: { title in
            rename(item, title)
        },
        onRemove: {
            remove(item)
        }
    )
}
```

A handler is statements, a function written in place, or the name of a function of the script. In statements, `$event` is the first value of the event, under the name the component gave it, or `event` where a `v-for` already uses that name. TypeScript checks what is given against what the component declares: a prop of the wrong type, or a handler that takes a string for a number, is an error at its line.

`build` follows imports, so `Checklist.vue` alone brings `ChecklistItem.vue` with it. Compile the components of an app together: `position` is an `Int` because every `:position` that is given is one, and what `toggle` hands over is typed by every `emit`.

Props and events are declared with their types. An object is a prop, or the value of an event, when its interface is in [a file that both components import](#objects-and-functions). A prop that may be missing, a default, slots and `v-model` on a component are refused for now. So is a `watchEffect` that raises an event: it would raise it again whenever anything it could read changes, which is more often than Vue does. A `watch` raises it exactly when its source changes.

## Inputs

`v-model` on an `Input` or a `Toggle` becomes a binding to the state, or to the field, that it names:

```vue
<Input v-model="form.name" placeholder="Name" />
<Toggle v-model="form.newsletter" />
<Toggle v-for="todo in todos" :key="todo.id" v-model="todo.done" />
```

```swift
TextField(text: $form.name) {
    Text(verbatim: "Name")
}
Toggle(isOn: $form.newsletter) {}
    .labelsHidden()
ForEach(todos, id: \.id) { todo in
    Toggle(isOn: Bindable(todo).done) {}
        .labelsHidden()
}
```

An `Input` takes a string and a `Toggle` a boolean. Both need their `v-model` for now.

## Layout and style

`Column` and `Row` lay out children in order, with zero spacing by default. `Stack axis="horizontal"` is the explicit-axis variant. `Box` overlays its children. `Grid` supports a single row of columns or a single column of rows, with `auto`, fixed lengths and equal flexible tracks (`1fr`). Use `col` or `row` to assign a child to a track.

```vue
<template>
  <Column class="card">
    <Text class="title">Shopping list</Text>
    <Grid columns="1fr auto">
      <Text col="0">Unpaid</Text>
      <Text col="1">3</Text>
    </Grid>
  </Column>
</template>

<style scoped>
.card {
  padding: 12 16;
  background-color: white;
  border-radius: 12;
}
.title {
  font-size: 18;
  font-weight: 600;
}
</style>
```

A child fills the available space across a stack by default. Along the stack it takes its natural size. Size, alignment, margin, padding, color, corner radius and font styles are resolved into the IR before native modifiers are generated. Sizes use logical units, expressed in points in SwiftUI and dp in Compose. Native text sizes use points and sp respectively. Classes override tag rules, and element attributes override both. The compiler reports unsupported selectors, CSS properties and grid arrangements at the source.

## Screens and glass

`Navigation` holds the root `Screen`. A screen accepts a `Toolbar` and one content element. Each `Action` takes a title or semantic action, a `start` or `end` placement and a click handler. Vue conditions can show different actions as the screen changes.

```vue
<Navigation>
  <Screen>
    <Toolbar title="Expenses" large-title>
      <Action v-if="isAdding" action="close" placement="start" @click="close" />
      <Action v-if="isAdding" text="Save" placement="end" @click="save" />
      <Action v-else action="add" placement="end" @click="isAdding = true" />
    </Toolbar>
    <Scroll>
      <Column><Text>Expenses</Text></Column>
    </Scroll>
  </Screen>
</Navigation>
```

`Icon` takes a semantic name, width and height. Available names are `add`, `close`, `check-circle`, `circle`, `bookmark`, `edit` and `star`. SwiftUI maps these to SF Symbols and Compose draws the corresponding vector. A toolbar action can also display text on platforms without a corresponding graphic. Multi-screen routing is still outside the supported subset.

### Glass

`Glass` is a layout with a shaped surface. It uses the same `rows`, `columns` and child placement as `Grid`. Set `variant` to `regular` or `clear`, `radius` to a length or `capsule`, and `tint` to a supported color. `GlassGroup spacing="16"` describes how close neighbouring glass surfaces may join on systems that support it.

```vue
<Glass radius="26" vertical-alignment="bottom" class="composer">
  <Column>
    <Input v-model="title" placeholder="What was it for?" />
    <Button @click="save">Save</Button>
  </Column>
</Glass>
```

SwiftUI uses Liquid Glass on iOS/macOS 26 or later and a material on earlier supported systems. Compose uses a clipped translucent background with the requested shape and tint. Interactive glass and group blending are Apple-specific visual effects. Inputs and buttons inside the surface stay interactive on both backends.

## An app that runs

`--app <Name>` creates a native project around the first component on the command line. Its root must have no required props. Imported components and shared models get their own generated files.

| Target              | Platform           | Project                                                |
| ------------------- | ------------------ | ------------------------------------------------------ |
| `swiftui` (default) | `mobile` (default) | `<Name>.swiftpm`, opened in Xcode                      |
| `swiftui`           | `desktop`          | Swift package with a macOS executable                  |
| `compose`           | `mobile`           | Android Gradle project, manifest and launcher activity |
| `compose`           | `desktop`          | Desktop JVM Gradle project with an application window  |

For mobile packages, `--id com.example.expenses` selects the bundle or Android application identifier. If omitted, the compiler derives a `com.example` identifier from the application name. The source of each project is the Vue component and its imports. Regeneration overwrites generated files of the same name.

## Computed values, watchers and effects

A `computed` becomes a computed property of the view, and a `watch` becomes an `onChange` on its root:

```ts
const score = ref(0)
const best = ref(0)
const trend = ref('Steady')

const isWinning = computed(() => score.value >= 3)

watch(score, (value, previous) => {
  trend.value = value > previous ? 'Up' : 'Down'
  if (value > best.value) best.value = value
})
```

```swift
@State private var score: Int = 0
@State private var best: Int = 0
@State private var trend: String = "Steady"

private var isWinning: Bool {
    score >= 3
}

var body: some View {
    VStack(spacing: 0) {
        …
    }
    .onChange(of: score) { previous, value in
        trend = value > previous ? "Up" : "Down"
        if value > best {
            best = value
        }
    }
}
```

`watch` takes a ref, a computed value or a getter, and `{ immediate: true }` becomes `initial: true`. `onChange` hands its closure the previous value first, so the two names change places. An array is watched with `{ deep: true }`, which is the only way Vue sees a `push`.

Several sources become one `onChange`, so that the callback runs once however many of them changed together. A `watchEffect` is an `onChange` of everything its function reads, run once at the start:

```ts
watchEffect(() => {
  greeting.value = form.value.newsletter ? `${form.value.name}, subscribed` : form.value.name
})

watch([() => form.value.name, () => address.value.city], ([name, city]) => {
  saved.value = false
  address.value.notes.push(`${name} in ${city}`)
})
```

```swift
.onChange(of: [form.name, address.city] as [AnyHashable]) {
    let name = form.name
    let city = address.city
    saved = false
    address.notes.append("\(name) in \(city)")
}
.onChange(of: [form.newsletter, form.name] as [AnyHashable], initial: true) {
    greeting = form.newsletter ? "\(form.name), subscribed" : form.name
}
```

Vue finds out what an effect reads while it runs, and SwiftUI has to be told beforehand, so the effect is given everything it could read. That makes it run at least as often as in Vue, and running again changes nothing unless the effect changes what it reads. One that does is refused:

```ts
watchEffect(() => {
  count.value++
})
```

```
src/Counter.vue:6:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]
```

## Type checking

Before anything is translated, the component is checked by TypeScript: the script, and every expression of the template with refs unwrapped as a template unwraps them. A component with a type error is not compiled, and the error points at the `.vue` file:

```vue
<Text :text="`Total: ${total}`" />
<Button text="Add" @click="count = 'one'" />
```

```
src/Total.vue:9:29: error: TS2304: Cannot find name 'total'. [typescript]
src/Total.vue:10:30: error: TS2322: Type 'string' is not assignable to type 'number'. [typescript]
```

Types are also what the output is built from. The Swift type of a state is the type TypeScript gave its `ref`.

## Refusals

When Typewing meets code it does not translate yet, the build stops there:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visits = ref(0)

function visit() {
  visits.value = Math.min(visits.value + 1, 99)
}
</script>

<template>
  <Stack>
    <Text :text="`Visits: ${visits}`" letterSpacing="2" />
    <Button text="Visit" @click="visit" />
  </Stack>
</template>
```

```
src/Profile.vue:7:18: error: Math.min is not supported yet [unsupported-expression]
src/Profile.vue:13:40: error: letterSpacing is not supported on Label yet [unknown-attribute]
```

One build reports every refusal of a component, and no file is written for it. An attribute Typewing does not know is refused like any other code. It is never dropped, because a view that silently loses its letter spacing is a different view.

## Numbers

JavaScript has one number type and Swift has several. Typewing holds a state as an `Int` when its initial value and every value assigned to it are integers, and as a `Double` otherwise. Where the two meet, it converts:

```ts
const count = ref(0)
const ratio = ref(1)

function scale() {
  count.value++
  ratio.value /= 2
  ratio.value = ratio.value * count.value
}
```

```swift
@State private var count: Int = 0
@State private var ratio: Double = 1.0

private func scale() {
    count += 1
    ratio /= 2.0
    ratio = ratio * Double(count)
}
```

The same goes for a computed value, for the elements of an array, for the item of a `v-for`, and for a field, a parameter and the result of a function. A length and a position are always integers:

```ts
const sizes = ref([36, 38])
const prices = ref([9.5])
const largest = ref(0)

const share = computed(() => largest.value / sizes.value.length)

function add() {
  sizes.value.push(largest.value + 2)
  prices.value = sizes.value
}
```

```swift
@State private var sizes: [Int] = [36, 38]
@State private var prices: [Double] = [9.5]
@State private var largest: Int = 0

private var share: Double {
    Double(largest) / Double(sizes.count)
}

private func add() {
    sizes.append(largest + 2)
    prices = sizes.map { Double($0) }
}
```

## Text

A string literal given to SwiftUI's `Text` is a localization key and is read as Markdown, and a number interpolated into it is formatted for the locale: `Text("\(2026)")` shows `2,026`. None of that is in the source, so Typewing emits `Text(verbatim:)`, which shows the string as it is.

## Strings and numbers

The methods a form and a search live on keep what they do in JavaScript:

```ts
const bill = ref('')
const percent = ref(15)

const amount = computed(() => Number(bill.value))
const isValid = computed(() => bill.value.trim() !== '' && !isNaN(amount.value))
const tip = computed(() => (amount.value * percent.value) / 100)
```

```vue
<Text :text="`Tip ${tip.toFixed(2)} at ${percent}%, on ${amount}`" />
```

```swift
private var amount: Double {
    Double(parsing: bill)
}

private var isValid: Bool {
    bill.trimmed != "" && !amount.isNaN
}

private var tip: Double {
    amount * Double(percent) / 100.0
}

Text(verbatim: "Tip \(tip.fixed(2)) at \(percent)%, on \(amount.text)")
```

Swift's own functions answer differently at the edges, so a file that needs one of these ends with it, in an extension that is private to that file:

| JavaScript            | Swift                   | Where Swift alone would differ                                               |
| --------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `` `${amount}` ``     | `amount.text`           | `86.0` for `86`, `1e-07` for `1e-7`, an exponent from 1e16 up                |
| `amount.toFixed(2)`   | `amount.fixed(2)`       | `0.12` for `(0.125).toFixed(2)`, which is `0.13`: a half goes to the even    |
| `Number(text)`        | `Double(parsing: text)` | no number for `''` and for `' 12 '`, which are 0 and 12, and one for `'nan'` |
| `Math.round(amount)`  | `amount.roundedHalfUp`  | `-3` for `Math.round(-2.5)`, which is `-2`                                   |
| `text.trim()`         | `text.trimmed`          | a byte order mark kept, and a next-line character taken out                  |
| `text.includes(part)` | `text.includes(part)`   | `false` when `part` is empty                                                 |

`toUpperCase` and `toLowerCase` are `uppercased(with: nil)` and `lowercased(with: nil)`, in no language in particular, as in JavaScript. `startsWith` and `endsWith` are `hasPrefix` and `hasSuffix`, `Math.floor`, `Math.ceil` and `Math.trunc` are `rounded(.down)`, `rounded(.up)` and `rounded(.towardZero)`, and `Math.abs` is `abs`. A test compiles the helpers and compares each with what Node gives over a table of values, the rounding cases among them.

A number that only ever holds integers is still an `Int`, and is written as text and rounded with nothing added.

## How it works

The Vue frontend reads `<script setup lang="ts">`, checks expressions against Vue and imported TypeScript types, and processes the template. The shared UI package resolves component names, layout and style. It produces a versioned JSON IR containing state, views, events, statements, dependencies and source locations.

| Package               | Responsibility                                                               |
| --------------------- | ---------------------------------------------------------------------------- |
| `typewing-vue`        | Vue SFCs, directives, interpolation, refs and component bindings             |
| `typewing-typescript` | Typed expressions and statements, numeric inference                          |
| `typewing-ui`         | Public components, their attributes, layout rules and scoped style           |
| `typewing-ir`         | Typed data exchanged between frontend and backends                           |
| `typewing-swiftui`    | Swift views, models, helpers and Apple application hosts                     |
| `typewing-compose`    | Kotlin composables, observable models, controls and Gradle application hosts |
| `typewing`            | Compiler API, CLI, source and target selection                               |
| `create-typewing`     | Project creator and example source                                           |

The compiler packages use the `@rafaelaugusto` scope. The shared UI package depends on the IR. Each native backend also depends only on the IR. This leaves Vue directives in the Vue package and lets a future JSX frontend reuse the same vocabulary and target code.

## Sources and targets

Vue is implemented. The two target backends are SwiftUI and Compose. A future React frontend can use the same Typewing components in JSX and supply its own lowering for hooks. See [Compose](./docs/guide/compose.md) for build prerequisites and [platform behaviour](./docs/guide/differences.md) for differences between hosts.

## Status and limits

Vue components compile to SwiftUI for iOS and macOS and to Compose for Android and desktop JVM. React is a planned source frontend.

| Area            | Supported                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Components      | `.vue` files with `<script setup lang="ts">` and a template with one root, importing one another                                                         |
| Props, events   | `defineProps<{ … }>()` with props that are always given, `defineEmits<{ name: [value: type] }>()`, `emit`, and `:prop`, `@event`, `$event` on a tag      |
| State           | `ref` of a number, a string, a boolean, an object or an array of those, with a constant initial value                                                    |
| Objects         | `interface` and `type` with fields that are always there, in a component or in a `.ts` file that components import, and `ref({ … })`                     |
| Computed values | `computed` with a function that only returns an expression                                                                                               |
| Watchers        | `watch` on one source or several, each a ref, a computed value or a getter, with `immediate` and `deep`; `watchEffect`                                   |
| Functions       | With parameters and a result; `function` declarations and arrow functions                                                                                |
| Variables       | `const` and `let` with a first value, in a function, a handler, a watcher or an effect                                                                   |
| Statements      | Assignment (`=`, `+=`, `-=`, `*=`, `/=`) to a state, a variable or a field, `++`, `--`, `if` and `else`, `return`, calls to the component's functions    |
| Values          | Literals, template literals, arrays, objects, fields, calls, `+ - * /`, string concatenation, `=== !== < <= > >=`, `&& \|\| !`, `? :`, `.length`         |
| Arrays          | `filter`, `map`, `some`, `every`, `findIndex`, `reduce` with a value to start from, `includes`, `indexOf`, `[...spread]`, `push`, `splice(start, count)` |
| Strings         | `trim`, `toUpperCase`, `toLowerCase`, `includes`, `startsWith`, `endsWith`, `.length`, `String(value)`, `toString()`                                     |
| Numbers         | `Number(text)`, `isNaN`, `Number.isNaN`, `toFixed(digits)`, `Math.round`, `Math.floor`, `Math.ceil`, `Math.trunc`, `Math.abs`                            |
| Template        | Static attributes, `:attribute`, `@event`, `v-model`, `v-if`, `v-else-if`, `v-else`, `v-show`, `v-for` over an array or a number, `<template>`           |
| Elements        | `Column`, `Row`, `Stack`, `Box`, `Grid`, `Text` and `Button` with text children or `:text`, `Input` and `Toggle` with `v-model`                          |
| Screens         | `Navigation`, `Screen`, `Toolbar`, `Action`, `Scroll` and `Icon` with semantic names                                                                     |
| An app          | `--app` creates an Apple Swift package or a Gradle project for Android or desktop                                                                        |
| Glass           | `Glass` and `GlassGroup` with a native Apple material and a Compose translucent fallback                                                                 |
| Styles          | `<style scoped>` with rules for classes and tags, and the same properties as attributes: size, alignment, margin, padding, colors, corners, font         |

### Refused

Everything else is refused, including loops, destructuring, the array, string and number methods not listed (`find`, `slice`, `sort`, `pop`, `split`, `replace`, `parseFloat` and `Math.max` among them), `v-for` over an object, `reactive`, slots, optional props, imports other than Vue's, components and types, and the styles [listed above](./docs/guide/layout-and-style.md).

See [platform behaviour](./docs/guide/differences.md) for host-specific details.

## Development

```sh
npm test            # the suite; on a Mac with Xcode it type-checks the generated Swift for iOS and macOS
npm run typecheck   # sources and tests
npm run build
npm run format
```

Every fixture is one app at each stage of the pipeline:

```
fixtures/counter/
  vue/Counter.vue   the source
  ir.json                        what the frontend makes of it
  swiftui/Counter.swift          what the backend writes
```

The frontend is tested from the source to `ir.json`, the backend from `ir.json` to Swift, and the compiler from end to end. Refusals have their own cases under `packages/*/test/refusals/`: a source file next to the report it must produce. After an intended change, `npx vitest run -u` rewrites the expected files.

An example is a whole app, kept with what `--app` writes from it:

```
examples/expenses/
  src/                   the app in Vue
  ios/Expenses.swiftpm   the app in SwiftUI, to read and to open in Xcode
  macos/Expenses         SwiftUI for macOS
  android/Expenses       Android Gradle application
  desktop/Expenses       Compose Desktop JVM application
```

The suite regenerates all four projects and compares them. The Compose workflow assembles the Android APK and exercises the desktop expense flow with a Compose UI test. On a Mac with Xcode it also type-checks the sources of each app together, for iOS and for macOS, and each manifest against the one Xcode reads packages with.

The guide is at [typewing.rafaelaugusto.dev](https://typewing.rafaelaugusto.dev). It is a [VitePress](https://vitepress.dev) site in `docs/`, and what moves on it is [Jolt](https://github.com/rafaelaugustos/jolt). Its home page quotes `examples/expenses` from the files themselves, so its build fails when a line it quotes is gone.

```sh
npm run docs:dev     # the site, served while it is written
npm run docs:build   # the site as a host would serve it, in docs/.vitepress/dist
```

The packages are released together, at one version, and a project is made with the compiler of the creator that made it. A release starts by moving all of them to the next version, with the pins between them and the lockfile:

```sh
node scripts/release.ts version 0.2.0
```

Once that is on `main`, publishing a GitHub release whose tag is the version, as `v0.2.0`, runs [`.github/workflows/release.yml`](https://github.com/rafaelaugustos/typewing/blob/main/.github/workflows/release.yml). It checks that the tag is on `main` and that every package is at its version, runs the build, the type checks, the formatting and the suite, and publishes each package after the ones it depends on, with provenance and the `NPM_TOKEN` secret. A version that is on npm already is skipped, so a release that stopped halfway is finished by running the workflow again from its tag. A version with a dash, as `0.2.0-rc.1`, goes out under `next`.

The packages are public, in the `@rafaelaugusto` scope on npm: the compiler is `@rafaelaugusto/typewing`, the parts it is made of are `@rafaelaugusto/typewing-*`, and `@rafaelaugusto/create-typewing` is what `npm create @rafaelaugusto/typewing` runs. The token's account has to be able to publish to that scope: npm answers `404 Not Found` to a package of a scope that the account cannot publish to, and to a token it does not know.

## Prior art

[nstudio/nativescript-compiler](https://github.com/nstudio/nativescript-compiler) compiles a whole NativeScript app, `@nativescript/core` included, to Swift and Kotlin with JavaScript's semantics, over UIKit and the Android SDK. Typewing's rule of refusing what it cannot translate faithfully comes from there. The two differ in what they produce: that compiler keeps NativeScript's own views, and Typewing emits SwiftUI and Compose.

## License

[MIT](./LICENSE).
