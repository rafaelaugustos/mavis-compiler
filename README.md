<p align="center">
  <img src=".github/assets/logo.png" alt="Typewing" width="260">
</p>

<h1 align="center">Typewing</h1>

<p align="center">
  An experimental compiler that turns TypeScript UI code into native <a href="https://developer.apple.com/swiftui/">SwiftUI</a> views, starting with <a href="https://nativescript.org">NativeScript</a>.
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
  <img src="https://img.shields.io/badge/source-NativeScript--Vue-3b6fd4" alt="Source: NativeScript-Vue">
  <img src="https://img.shields.io/badge/target-SwiftUI-2f9e6b" alt="Target: SwiftUI">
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
import { ref } from 'nativescript-vue'

const count = ref(0)

function increment() {
  count.value++
}
</script>

<template>
  <StackLayout>
    <Label :text="`Count: ${count}`" />
    <Button text="Increment" @tap="increment" />
  </StackLayout>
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

A NativeScript app ships a JavaScript engine and builds its views at run time. Typewing takes the other route for the part of an app that is user interface: it reads a component at build time and writes the SwiftUI view a developer would have written by hand. A `ref` becomes `@State`, a `computed` becomes a computed property, a function becomes a method, an interface becomes a class, the template becomes `body`. The result is plain Swift, with no JavaScript engine and nothing of NativeScript left at run time.

Typewing translates a subset of TypeScript and of NativeScript, and today that subset is small. Code outside it stops the build with the file and the line. Typewing never writes Swift that behaves differently from the source.

Sources and targets meet in an intermediate representation, so a new source framework or a new target is one package, not a rewrite. NativeScript-Vue and SwiftUI are the first pair. Jetpack Compose, React Native and Flutter are meant to follow.

## Features

- [Readable SwiftUI](#what-you-write-and-what-you-get): one `View` per component, with the names you gave your state and functions.
- [Conditions and lists](#conditions-and-lists): `v-if`, `v-else`, `v-show` and `v-for` become `if`, `else` and `ForEach`.
- [Objects and functions](#objects-and-functions): an interface becomes an observable class, and a function keeps its parameters and its result.
- [Variables and arrays](#variables-and-arrays): `const` and `let`, and the methods a list lives on, from `filter`, `map` and `reduce` to `splice`.
- [Components](#components): props become constants of the view, events become closures, and an import becomes a view inside another.
- [Inputs](#inputs): `v-model` on a `TextField` or a `Switch` becomes a binding.
- [Layout and style](#layout-and-style): layouts place their children as NativeScript does, and scoped CSS becomes modifiers.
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

### What is in a project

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

`ios/` and `macos/` are written again by every build, so they are kept out of git and what is changed there by hand is lost. [An app that runs](#an-app-that-runs) says what is in them.

### Without the questions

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

### In a project that is already there

```sh
npm install --save-dev @rafaelaugusto/typewing
npx typewing build src/Home.vue --out ios
```

That writes `ios/Home.swift`, which can be added to any SwiftUI target. `build` takes one or more `.vue` files, follows their imports of other components, and writes one Swift file per component into the `--out` directory. With `--app` it writes [an app](#an-app-that-runs) instead, and with `--platform desktop` it writes for a Mac.

### From the repository

```sh
git clone https://github.com/rafaelaugustos/typewing.git
cd typewing
npm install
npm run build
node packages/compiler/dist/cli.js build fixtures/counter/nativescript-vue/Counter.vue --out out
```

That is the compiler as it is on `main`. [examples/expenses](./examples/expenses) is a list of expenses with a form, a filter and two totals, on one screen with a bar and glass, kept with the apps that are written from it.

## What you write and what you get

| NativeScript-Vue                                         | SwiftUI                                                   |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `const count = ref(0)`                                   | `@State private var count: Int = 0`                       |
| `const title = ref('Scoreboard')`                        | `@State private var title: String = "Scoreboard"`         |
| `function increment() { count.value++ }`                 | `private func increment() { count += 1 }`                 |
| `const reset = () => { home.value = 0 }`                 | `private func reset() { home = 0 }`                       |
| `<StackLayout>`                                          | `VStack(spacing: 0) { … }`                                |
| `<StackLayout orientation="horizontal">`                 | `HStack(spacing: 0) { … }`                                |
| `<Label :text="title" />`                                | `Text(verbatim: title)`                                   |
| ``<Label :text="`Count: ${count}`" />``                  | `Text(verbatim: "Count: \(count)")`                       |
| `<Label :text="'Total: ' + (home + away)" />`            | `Text(verbatim: "Total: \(home + away)")`                 |
| `<Button text="Reset" @tap="reset" />`                   | `Button { reset() } label: { Text(verbatim: "Reset") }`   |
| `@tap="home++"`                                          | `home += 1`                                               |
| `const names = ref<string[]>([])`                        | `@State private var names: [String] = []`                 |
| `names.value.push(name)`                                 | `names.append(name)`                                      |
| `names.value.length`                                     | `names.count`                                             |
| `const isFull = computed(() => left.value === 0)`        | `private var isFull: Bool { left == 0 }`                  |
| `watch(score, (value, previous) => { … })`               | `.onChange(of: score) { previous, value in … }`           |
| `if (count.value > 9) { … } else { … }`                  | `if count > 9 { … } else { … }`                           |
| `ready && !busy ? 'Go' : 'Wait'`                         | `ready && !busy ? "Go" : "Wait"`                          |
| `<Label v-if="isFull" … />`, `v-else-if`, `v-else`       | `if isFull { … } else if … { … } else { … }`              |
| `<Label v-for="name in names" :key="name" … />`          | `ForEach(names, id: \.self) { name in … }`                |
| `<Label v-for="todo in todos" :key="todo.id" … />`       | `ForEach(todos, id: \.id) { todo in … }`                  |
| `<Label v-for="row in rows" … />`, `rows` a number       | `ForEach(1..<rows + 1, id: \.self) { row in … }`          |
| `<Label v-show="saved" … />`                             | `if saved { … }`                                          |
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
| `<TextField v-model="draft" hint="Name" />`              | `TextField(text: $draft) { Text(verbatim: "Name") }`      |
| `<Switch v-model="form.newsletter" />`                   | `Toggle(isOn: $form.newsletter) {}.labelsHidden()`        |
| `<Frame><Page>…</Page></Frame>`                          | `NavigationStack { … }`                                   |
| `<ActionBar title="Journal" />`                          | `.navigationTitle(Text(verbatim: "Journal"))`             |
| `<ActionItem ios.systemIcon="24" @tap="close" />`        | `ToolbarItem(placement: .topBarLeading) { Button { … } }` |
| `<ScrollView>`                                           | `ScrollView { … }`                                        |
| `<Image src="sys://star.fill" />`                        | `Image(systemName: "star.fill")`                          |
| `<GlassView>`                                            | `.glass()`, Liquid Glass from iOS 26                      |
| `watchEffect(() => { total.value = a.value })`           | `.onChange(of: a, initial: true) { total = a }`           |
| `watch([a, b], () => { … })`                             | `.onChange(of: [a, b] as [AnyHashable]) { … }`            |

A view is also written with the modifiers that size and place it as NativeScript does, which this table leaves out: see [Layout and style](#layout-and-style). [`fixtures/`](./fixtures) holds complete components with the Swift each one produces.

## Conditions and lists

`v-if`, `v-else-if` and `v-else` become one `if`, and `v-for` becomes a `ForEach`. Each of them also goes on a `<template>` that wraps several elements.

```vue
<Label v-if="isEmpty" text="Nobody yet" />
<template v-else>
  <Label :text="`${count} invited`" />
  <Label v-for="(guest, index) in guests" :key="index" :text="`${index + 1}. ${guest}`" />
</template>
<StackLayout v-for="name in waiting" :key="name" orientation="horizontal">
  <Label :text="name" />
  <Button text="Seat" @tap="guests.push(name)" />
</StackLayout>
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
<Button v-for="star in stars" :key="star" :text="symbol(star)" @tap="rate(star)" />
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

NativeScript collapses an element whose `v-show` is false, so that it takes no room. On screen that is the element inside an `if`, and that is what `v-show` becomes.

A condition has to be a boolean. JavaScript also takes a number, a string or an array there, and Typewing does not guess what was meant:

```vue
<Label v-if="items.length" :text="`${items.length} items`" />
<Label v-if="note" :text="note" />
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
  <StackLayout orientation="horizontal">
    <Label :text="message.subject" />
    <Switch v-model="message.isRead" />
    <Button text="Archive" @tap="emit('archive', message)" />
  </StackLayout>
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
import { ref } from 'nativescript-vue'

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

`v-model` on a `TextField` or a `Switch` becomes a binding to the state, or to the field, that it names:

```vue
<TextField v-model="form.name" hint="Name" />
<Switch v-model="form.newsletter" />
<Switch v-for="todo in todos" :key="todo.id" v-model="todo.done" />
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

A `TextField` takes a string and a `Switch` a boolean. Both need their `v-model` for now.

## Layout and style

A NativeScript layout and a SwiftUI stack do not place their children the same way, so every view is written with the modifiers that make it stand where NativeScript puts it. The styles come from the classes of a `<style scoped>` block, from rules for a tag, and from the element's own attributes.

```vue
<template>
  <StackLayout class="screen">
    <Label text="Team plan" class="title" />
    <GridLayout columns="*, auto" class="card">
      <Label col="0" text="Pay by the year" />
      <Switch col="1" v-model="isYearly" />
    </GridLayout>
    <Button text="Continue" class="primary" @tap="confirm" />
  </StackLayout>
</template>

<style scoped>
.screen {
  padding: 20;
  background-color: #f2f2f7;
}
.title {
  font-size: 30;
  font-weight: bold;
}
.card {
  background-color: white;
  border-radius: 14;
  padding: 10 16;
  margin: 16 0;
}
.primary {
  color: white;
  background-color: #007aff;
  border-radius: 12;
  padding: 14 0;
}
</style>
```

```swift
VStack(spacing: 0) {
    Text(verbatim: "Team plan")
        .font(.system(size: 30, weight: .bold))
        .lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
    HStack(spacing: 0) {
        Text(verbatim: "Pay by the year")
            .lineLimit(1)
            .frame(maxWidth: .infinity, alignment: .leading)
        Toggle(isOn: $isYearly) {}
            .labelsHidden()
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 10)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(.white)
    .clipShape(.rect(cornerRadius: 14))
    .padding(.vertical, 16)
    Button {
        confirm()
    } label: {
        Text(verbatim: "Continue")
            .foregroundStyle(.white)
            .padding(.vertical, 14)
            .frame(maxWidth: .infinity)
            .background(Color(red: 0, green: 122 / 255, blue: 1))
            .clipShape(.rect(cornerRadius: 12))
    }
}
.padding(20)
.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
.background(Color(red: 242 / 255, green: 242 / 255, blue: 247 / 255))
```

What NativeScript does without being asked is written out, since SwiftUI does something else:

| NativeScript                                                     | SwiftUI                                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| A child stretches across its `StackLayout`                       | `.frame(maxWidth: .infinity, alignment: .leading)`                      |
| `horizontalAlignment="right"`: as wide as it needs, at the right | `.frame(maxWidth: .infinity, alignment: .trailing)` around it           |
| `width="120"`: that wide, in the middle                          | `.frame(width: 120)`, which the stack centers                           |
| A `Label` is one line, cut at its end                            | `.lineLimit(1)`, left out with `textWrap="true"`                        |
| A `Button` is pressed anywhere on it                             | its padding, frame and background are on its label                      |
| A layout holds its children from its top, or from its left       | `alignment: .top` or `.leading` on its frame                            |
| The root of a screen fills it                                    | `.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)`    |
| A `*` column takes what the others leave                         | `.frame(maxWidth: .infinity)` in an `HStack`                            |
| A row is as tall as its tallest child, which the others match    | `.fixedSize(horizontal: false, vertical: true)` on the row, when needed |

A `GridLayout` is one row of columns or one column of rows, each `*`, `auto` or a number of points, with one child in each. That covers a row with something at its end, and a screen with a header, a body that takes the rest, and a footer. With no rows and no columns, its children are one over another, each placed in the whole of it.

These properties are read, in a stylesheet or as an attribute of an element:

| Stylesheet                                   | Attribute                                  | SwiftUI                                       |
| -------------------------------------------- | ------------------------------------------ | --------------------------------------------- |
| `width`, `height`                            | `width`, `height`                          | `.frame(width:height:)`                       |
| `horizontal-align`, `vertical-align`         | `horizontalAlignment`, `verticalAlignment` | the alignment of a frame as large as the room |
| `margin`, `margin-top` and the other sides   | `margin`, `marginTop`, …                   | `.padding()` outside the background           |
| `padding`, `padding-top` and the other sides | `padding`, `paddingTop`, …                 | `.padding()` inside it                        |
| `background-color`                           | `backgroundColor`                          | `.background()`                               |
| `border-radius`                              | `borderRadius`                             | `.clipShape(.rect(cornerRadius:))`            |
| `opacity`                                    | `opacity`                                  | `.opacity()`                                  |
| `color`                                      | `color`                                    | `.foregroundStyle()`                          |
| `font-size`, `font-weight`                   | `fontSize`, `fontWeight`                   | `.font(.system(size:weight:))`                |
| `text-align`, on a `Label`                   | `textAlignment`                            | the alignment of its frame, and of its lines  |
| `white-space`, on a `Label`                  | `textWrap`                                 | `.lineLimit(1)` or none                       |

A length is a number of points, as NativeScript reads a number with no unit. A color is hexadecimal with three, four, six or eight digits, `rgb()`, `rgba()` or a basic name. The rules for a tag come first, the rules for its classes over them, and its attributes over both.

A component is laid out for the room it has where it is shown: one that a `StackLayout` holds stretches across it, and one that nothing shows fills the screen. A component shown in two kinds of place, across a layout in one and along it in another, is refused for now.

Refused, each at its line: a `<style>` block that is not `scoped` or not plain CSS, selectors other than a class or a tag, `@media` and other at-rules, a class with no rule in the component, `:class` and any style that is worked out, lengths in `px` or `%`, a `GridLayout` with both rows and columns, two children in one row or one column of a grid that has several, and the properties not listed.

## Screens and glass

A `Page` is a screen, and the `Frame` around it is the navigation it is in. Its `ActionBar` gives the screen its title and the buttons of its bar, and what the page holds has the whole screen for room. `GlassView` and `GlassContainer` are the elements of [Jolt](https://github.com/rafaelaugustos/jolt) for Apple's Liquid Glass.

```vue
<template>
  <Frame>
    <Page>
      <ActionBar title="Journal">
        <ActionItem ios.systemIcon="24" ios.position="left" @tap="isOpen = false" />
        <ActionItem icon="sys://square.and.pencil" ios.position="right" text="Write" @tap="write" />
      </ActionBar>
      <GridLayout>
        <ScrollView>
          <StackLayout class="list">
            <Label v-for="entry in entries" :key="entry" :text="entry" />
          </StackLayout>
        </ScrollView>
        <GlassView verticalAlignment="bottom" horizontalAlignment="center" class="pill">
          <Button text="New entry" @tap="write" />
        </GlassView>
      </GridLayout>
    </Page>
  </Frame>
</template>

<style scoped>
.list {
  padding: 16;
}
.pill {
  padding: 12 20;
  margin-bottom: 12;
}
</style>
```

```swift
NavigationStack {
    ZStack {
        ScrollView {
            VStack(spacing: 0) {
                ForEach(entries, id: \.self) { entry in
                    Text(verbatim: entry)
                        .lineLimit(1)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity)
        }
        ZStack {
            Button {
                write()
            } label: {
                Text(verbatim: "New entry")
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .glass()
        .padding(.bottom, 12)
        .frame(maxHeight: .infinity, alignment: .bottom)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .navigationTitle(Text(verbatim: "Journal"))
    .toolbarTitleDisplayMode(.inline)
    .toolbar {
        ToolbarItem(placement: .topBarLeading) {
            Button {
                isOpen = false
            } label: {
                Label {
                    Text("Close")
                } icon: {
                    Image(systemName: "xmark")
                }
            }
        }
        ToolbarItem(placement: .topBarTrailing) {
            Button {
                write()
            } label: {
                Label {
                    Text(verbatim: "Write")
                } icon: {
                    Image(systemName: "square.and.pencil")
                }
            }
        }
    }
}
```

| NativeScript                                               | SwiftUI                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `<Frame>` around a `Page`                                  | `NavigationStack { … }`                                                  |
| `<Page>` that is the root of its component                 | the view alone, for whatever shows it to put in a `NavigationStack`      |
| `<ActionBar title="…">`                                    | `.navigationTitle()`, with `.toolbarTitleDisplayMode(.inline)`           |
| `iosLargeTitle="true"`                                     | `.toolbarTitleDisplayMode(.large)`                                       |
| `<ActionItem text="Edit" @tap="…">`                        | a `Button` in a `ToolbarItem`, at the left unless `ios.position="right"` |
| `ios.systemIcon="24"`, one of UIKit's bar items            | the symbol or the word UIKit shows for it: `xmark`, `plus`, `Done`       |
| `icon="sys://square.and.pencil"`                           | `Image(systemName:)`, in a `Label` with its `text` for what it is called |
| `v-if`, `v-else-if` and `v-else` on an `ActionItem`        | `if … { ToolbarItem … } else { … }` in the toolbar                       |
| `actionBarHidden="true"`, or a bar with nothing in it      | `.toolbar(.hidden, for: .navigationBar)`                                 |
| `<ScrollView>`, with `orientation="horizontal"` or without | `ScrollView { … }`, `ScrollView(.horizontal) { … }`                      |
| `<GridLayout>` with no rows and no columns                 | `ZStack { … }`, each child where its alignment puts it                   |
| `<Image src="sys://star.fill">`                            | `Image(systemName:)`, resized to fit, in the tint of the app or its own  |
| `<GlassView>`                                              | `.glass()`: `.glassEffect()` from iOS 26, a blurred material before that |
| `<GlassContainer glassSpacing="16">`                       | `GlassGroup(spacing: 16) { … }`: a `GlassEffectContainer` from iOS 26    |

A `GlassView` is a `GridLayout` with glass for a background, and takes Jolt's attributes: `glassStyle` (`regular` or `clear`), `glassRadius` (`capsule` or a number of points), `glassTint` and `glassInteractive`. A file that uses glass ends with the two helpers that choose between Liquid Glass and what iOS 17 has, so the same view runs on both.

A `ScrollView` needs a size of its own along the way it scrolls, since what it holds has none to give it: it takes it from a `Page`, from a `*` row or from a `height`. An `Image` is a symbol of the system and has a width and a height.

Refused, each at its line: a `Page` or a `Frame` that is not the root of its component, a component with a `Page` shown inside another (going from one screen to another is next), a `NavigationButton`, a title view or a style on an `ActionBar`, an `ActionItem` under `v-for`, an `ActionItem` with an icon from a file, a `ScrollView` in a `StackLayout` with no size, an `Image` from a file or a URL, and `backgroundColor` or `borderRadius` on a `GlassView`.

## An app that runs

`--app <Name>` writes `<Name>.swiftpm` into the `--out` directory: a Swift package that Xcode and Swift Playgrounds open as an app, so there is no project file to write or to keep.

```
Expenses.swiftpm/
  Package.swift          what the app is called and told apart by, for iOS 17
  Sources/
    ExpensesApp.swift    where it starts
    Expenses.swift       a file for each component and each shared interface, as without --app
    ExpenseRow.swift
    Expense.swift
```

```swift
@main
struct ExpensesApp: App {
    var body: some Scene {
        WindowGroup {
            Expenses()
        }
    }
}
```

The app opens on the component of the first file given to `build`, which takes no props. A `Page` that is the root of that component with no `Frame` around it gets its `NavigationStack` from the app, as a screen gets it from whoever shows it.

`--id` is the bundle identifier. Without it the app is `com.example.<name>`, which is one to try it with and not one to release it under.

Every build writes the whole package again, `Package.swift` included, so what is changed there by hand is lost at the next one. The app has no icon and no assets yet.

Refused: a first file whose component has props, and a component or a shared interface called `<Name>App`, which is what the app is called in Swift.

### On a Mac

`--platform desktop` writes the views for a Mac, and with `--app` a package that runs there:

```sh
node ../../packages/compiler/dist/cli.js build src/Expenses.vue --out macos --app Expenses --platform desktop
swift run --package-path macos/Expenses
```

```
Expenses/
  Package.swift          what the app is called, for macOS 14
  Sources/
    ExpensesApp.swift    where it starts, and where it says that it is an app
    Expenses.swift       the same components, written for a Mac
    ExpenseRow.swift
    Expense.swift
```

The views are the ones written for an iPhone, except where a Mac would show something else:

| In the source                  | For an iPhone and an iPad                | For a Mac                                                     |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------------- |
| An `ActionItem`, left or right | `.topBarLeading`, `.topBarTrailing`      | `.navigation`, `.primaryAction`, in the toolbar of the window |
| `iosLargeTitle="true"`         | `.toolbarTitleDisplayMode(.large)`       | nothing: a window has one size of title                       |
| A `Page` with no bar           | `.toolbar(.hidden, for: .navigationBar)` | `.toolbar(.hidden, for: .windowToolbar)`                      |
| `Button`                       | a `Button`                               | with `.buttonStyle(.link)`: a Mac draws a bezel around it     |
| `TextField`                    | a `TextField`                            | with `.textFieldStyle(.plain)`: a Mac draws a border in it    |
| `Switch`                       | a `Toggle`                               | with `.toggleStyle(.switch)`: a Mac draws a checkbox          |

The package is run as it is, with `swift run` or from Xcode. It is not an app to hand to someone: it has no bundle, no icon and no identifier, so `--id` is refused with it. Started from a terminal, its window can open behind the terminal's.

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
<Label :text="`Total: ${total}`" />
<Button text="Add" @tap="count = 'one'" />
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
  <StackLayout>
    <Label :text="`Visits: ${visits}`" letterSpacing="2" />
    <Button text="Visit" @tap="visit" />
  </StackLayout>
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
<Label :text="`Tip ${tip.toFixed(2)} at ${percent}%, on ${amount}`" />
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

```
Counter.vue
  │  frontend: reads the component, checks it with TypeScript
  ▼
intermediate representation: models, state, computed values, functions, watchers and a view tree, as plain data
  │  backend: writes the target's code
  ▼
Counter.swift
```

| Package                                                                   | What it holds                                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`@rafaelaugusto/typewing-ir`](./packages/ir)                             | The intermediate representation, spans and diagnostics                                      |
| [`@rafaelaugusto/typewing-typescript`](./packages/typescript)             | Typed TypeScript lowered to the representation                                              |
| [`@rafaelaugusto/typewing-nativescript-vue`](./packages/nativescript-vue) | Frontend: Vue's syntax and NativeScript's elements                                          |
| [`@rafaelaugusto/typewing-swiftui`](./packages/swiftui)                   | Backend: SwiftUI                                                                            |
| [`@rafaelaugusto/typewing`](./packages/compiler)                          | The pipeline and the command line                                                           |
| [`@rafaelaugusto/create-typewing`](./packages/create-typewing)            | What `npm create @rafaelaugusto/typewing` runs: its questions and what a project is made of |

A frontend never imports a backend, and a test fails when one does. Inside the NativeScript-Vue frontend, Vue's syntax and NativeScript's elements are kept apart too, so that NativeScript with another framework reuses the elements and React Native reuses nothing of NativeScript.

[docs/architecture.md](./docs/architecture.md) covers the representation, how a component is typed, and how to add an element, a source or a target.

## Sources and targets

| Source           | Status                                   |
| ---------------- | ---------------------------------------- |
| NativeScript-Vue | First slice, described below             |
| React Native     | Planned                                  |
| Flutter          | Planned, with a frontend written in Dart |

| Target          | Status                       |
| --------------- | ---------------------------- |
| SwiftUI         | First slice, described below |
| Jetpack Compose | Planned                      |

## Status and limits

Typewing is an experiment at its first slices: one component at a time, from source to Swift.

| Area            | Supported                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Components      | `.vue` files with `<script setup lang="ts">` and a template with one root, importing one another                                                                                                             |
| Props, events   | `defineProps<{ … }>()` with props that are always given, `defineEmits<{ name: [value: type] }>()`, `emit`, and `:prop`, `@event`, `$event` on a tag                                                          |
| State           | `ref` of a number, a string, a boolean, an object or an array of those, with a constant initial value                                                                                                        |
| Objects         | `interface` and `type` with fields that are always there, in a component or in a `.ts` file that components import, and `ref({ … })`                                                                         |
| Computed values | `computed` with a function that only returns an expression                                                                                                                                                   |
| Watchers        | `watch` on one source or several, each a ref, a computed value or a getter, with `immediate` and `deep`; `watchEffect`                                                                                       |
| Functions       | With parameters and a result; `function` declarations and arrow functions                                                                                                                                    |
| Variables       | `const` and `let` with a first value, in a function, a handler, a watcher or an effect                                                                                                                       |
| Statements      | Assignment (`=`, `+=`, `-=`, `*=`, `/=`) to a state, a variable or a field, `++`, `--`, `if` and `else`, `return`, calls to the component's functions                                                        |
| Values          | Literals, template literals, arrays, objects, fields, calls, `+ - * /`, string concatenation, `=== !== < <= > >=`, `&& \|\| !`, `? :`, `.length`                                                             |
| Arrays          | `filter`, `map`, `some`, `every`, `findIndex`, `reduce` with a value to start from, `includes`, `indexOf`, `[...spread]`, `push`, `splice(start, count)`                                                     |
| Strings         | `trim`, `toUpperCase`, `toLowerCase`, `includes`, `startsWith`, `endsWith`, `.length`, `String(value)`, `toString()`                                                                                         |
| Numbers         | `Number(text)`, `isNaN`, `Number.isNaN`, `toFixed(digits)`, `Math.round`, `Math.floor`, `Math.ceil`, `Math.trunc`, `Math.abs`                                                                                |
| Template        | Static attributes, `:attribute`, `@event`, `v-model`, `v-if`, `v-else-if`, `v-else`, `v-show`, `v-for` over an array or a number, `<template>`                                                               |
| Elements        | `StackLayout` (`orientation`), `GridLayout` (`rows` or `columns`), `Label` (`text`), `Button` (`text`, `tap`), `TextField`, `Switch` (`v-model`)                                                             |
| Screens         | `Frame`, `Page` (`actionBarHidden`), `ActionBar` (`title`, `iosLargeTitle`), `ActionItem` (`text`, `icon`, `ios.systemIcon`, `ios.position`, `tap`), `ScrollView` (`orientation`), `Image` (`src="sys://…"`) |
| An app          | `--app <Name>` writes a Swift package that Xcode opens as an app for iOS 17, or with `--platform desktop` one that runs on macOS 14. It opens on a component with no props                                   |
| Glass           | Jolt's `GlassView` (`glassStyle`, `glassRadius`, `glassTint`, `glassInteractive`) and `GlassContainer` (`glassSpacing`)                                                                                      |
| Styles          | `<style scoped>` with rules for classes and tags, and the same properties as attributes: size, alignment, margin, padding, colors, corners, font                                                             |

Everything else is refused, including loops, destructuring, the array, string and number methods not listed (`find`, `slice`, `sort`, `pop`, `split`, `replace`, `parseFloat` and `Math.max` among them), `v-for` over an object, `reactive`, slots, optional props, imports other than Vue's, components and types, and the styles [listed above](#layout-and-style). What compiles still differs from the NativeScript app in these ways:

- **Controls.** A `Button`, a `Switch` and a `TextField` are SwiftUI's, with their own size and look. A button's text that does not fit goes on to another line, where NativeScript cuts it in the middle.
- **Left and right.** `left` and `right` are the leading and the trailing edge, which swap in a language written from right to left.
- **Bar items.** UIKit names its own bar items in the language of the device. Typewing writes each name as a key, `Text("Done")`, which the app translates in its string catalog.
- **An empty bar.** NativeScript hides the bar of a first page that has no title and no item. Typewing decides that from the template, so a title that is bound and happens to be empty still has its bar, and so does a bar whose only items are under a condition that does not hold.
- **Scrolled content.** NativeScript makes what a `ScrollView` holds at least as tall as the view, so a background on it reaches the bottom. In SwiftUI it is as tall as it needs: put the background on the `ScrollView` or on the `Page`.
- **Glass.** Liquid Glass is drawn by the system, and looks as it does on the system the app runs on. Before iOS 26 a `GlassView` has the blur of a regular material, which is Jolt's `glassFallback="blur"`.
- **Scoped styles.** Vue also applies the scoped rules of a component to the root of a component it shows. Typewing keeps a component's rules to its own elements.
- **Integers.** A Swift `Int` traps on overflow where a JavaScript number loses precision. A `v-for` over a negative number is an error in both, and in Swift that error stops the app.
- **Strings.** `===`, `includes`, `startsWith` and `endsWith` compare the UTF-16 code units of two strings. Swift's `==`, `contains`, `hasPrefix` and `hasSuffix` also take two spellings of the same character, such as `é` written as one code point or as two, for equal.
- **Numbers in a string.** `Number()` reads a number written in decimal. `'0x1F'`, `'0b11'` and `'0o17'`, which JavaScript reads as 31, 3 and 15, are NaN.
- **Hidden views.** An element whose `v-show` is false leaves the view and comes back as a new one, so what the control itself was keeping, such as which field has the focus, starts again.
- **Arrays that are watched.** A watcher on an array runs when what the array holds changes. Vue also runs it when the array is replaced by an equal one.
- **Searching numbers.** `includes` finds `NaN` and no comparison in Swift does, so it is refused on numbers that may have a fraction. `indexOf` never finds it in either.
- **Versions.** `@Observable` and `onChange` in the form Typewing writes need iOS 17 or macOS 14. What is written for one does not build for the other, since a bar has other places on a Mac: `--platform` says which it is for.
- **On a Mac.** The app is the one NativeScript shows on an iPhone, in a window that can be any size. Its bar is the toolbar of the window, with one size of title, and a button in it is drawn as the Mac draws its own.

Next, one fixture at a time: going from one screen to another, then optional props and slots.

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
  nativescript-vue/Counter.vue   the source
  ir.json                        what the frontend makes of it
  swiftui/Counter.swift          what the backend writes
```

The frontend is tested from the source to `ir.json`, the backend from `ir.json` to Swift, and the compiler from end to end. Refusals have their own cases under `packages/*/test/refusals/`: a source file next to the report it must produce. After an intended change, `npx vitest run -u` rewrites the expected files.

An example is a whole app, kept with what `--app` writes from it:

```
examples/expenses/
  src/                   the app in NativeScript-Vue
  ios/Expenses.swiftpm   the app in SwiftUI, to read and to open in Xcode
  macos/Expenses         the same app for a Mac, to read and to run
```

The suite builds both again and compares. On a Mac with Xcode it also type-checks the sources of each app together, for iOS and for macOS, and each manifest against the one Xcode reads packages with.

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

[nstudio/nativescript-compiler](https://github.com/nstudio/nativescript-compiler) compiles a whole NativeScript app, `@nativescript/core` included, to Swift and Kotlin with JavaScript's semantics, over UIKit and the Android SDK. Typewing's rule of refusing what it cannot translate faithfully comes from there. The two differ in what they produce: that compiler keeps NativeScript's own views, and Typewing writes SwiftUI.

## License

[MIT](./LICENSE).
