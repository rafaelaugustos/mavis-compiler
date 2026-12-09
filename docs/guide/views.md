---
title: 'Views and state'
description: 'What a component becomes: one View, with its state, its functions and its template.'
---

# Views and state

A component becomes one `View`. Its state, its functions and its template keep the names they were given.

::: code-group

```vue [Counter.vue]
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

```swift [Counter.swift]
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

:::

## What becomes what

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

A view is also written with the modifiers that size and place it as NativeScript does, which this table leaves out: see [Layout and style](/guide/layout-and-style). [`fixtures/`](https://github.com/rafaelaugustos/typewing/tree/main/fixtures) holds complete components with the Swift each one produces.
