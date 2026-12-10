---
title: 'Variables and arrays'
description: 'const and let, and the methods a list lives on, from filter, map and reduce to splice.'
---

# Variables and arrays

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

A computed value such as `visible` also keeps its last result until `todos`, `hideDone` or the `done` of a todo changes. [Cached computed values](/guide/reactivity#cached-computed-values)

`filter`, `map`, `some`, `every` and `findIndex` take a function written in place that returns one expression. It may ask for the position as well as the element. A position that is not found is -1, as in JavaScript, and an object is looked for by which object it is.

## Counted loops and indexed reads

Vue and React can build local data using a numeric counter. Typewing checks the condition before each iteration, including changes to the bound inside the body. The counter goes out of scope after the loop.

```ts
function labels(): string[] {
  const names = ['Maya', 'Leo', 'Bea']
  const rows: string[] = []
  for (let i = 0; i < names.length; i++) {
    rows.push(names[i])
  }
  return rows
}
```

A direct `names[i]` works in this loop because the local literal has a fixed length and the counter visits its valid positions. You can also read a known position from a local array literal. For an arbitrary position, write `names[index] ?? 'Unknown'`. The fallback is evaluated only when the position is missing, including negative and fractional indices. Dart uses its usual `List` indexing and out-of-range failure.

The initial value, condition and update are all required. The step can count down or change by a numeric amount. The [Relay example](/guide/relay) combines a counted loop with `i % 12` to choose locally bundled avatars for 2,000 conversations.

## Sums with reduce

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

## Taking elements out

`splice(start, count)` takes elements out as JavaScript does: a start below zero counts from the end, and a start or a count past the end takes out what there is. Swift's own `remove(at:)` stops the app there, so a file that uses `splice` ends with a small extension of `Array`, private to that file, where `remove(from:count:)` comes from.

## An array is shared

An array is shared in JavaScript, and a value of its own in Swift. The two only differ once an array is changed in place, so a component that calls `push` or `splice` cannot also store an array that something else already holds:

```ts
names.value.push('Bia')
backup.value = names.value
```

```
src/Guests.vue:9:3: error: An array that is already held somewhere else would be shared by both, which is not supported yet: write a new one, as in [...array] [unsupported-sharing]
```

What `filter`, `map` or a spread gives is a new array, so it is stored freely. So is the array of a variable that made it and is not read again once it is stored.

## Reading does not change

A computed value, the template and the function given to an array method are only read, and SwiftUI reads them as often as it sees fit. A function they call cannot change state:

```ts
const fresh = computed(() => sizes.value.map((size) => size + bump()))
```

```
src/Sizes.vue:15:7: error: bump changes state, so it cannot be called where a value is only read [unsupported-call]
```
