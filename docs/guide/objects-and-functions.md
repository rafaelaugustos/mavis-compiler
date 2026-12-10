---
title: 'Objects and functions'
description: 'An interface becomes an observable class, and a function keeps its parameters and its result.'
---

# Objects and functions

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

It is a class and not a struct because a JavaScript object is shared by whatever holds it: `toggle` changes the todo that the list holds, not a copy. It is `@Observable` so that a view that read `todo.done` is drawn again when it changes, which is what a `ref` gives an object in Vue. Each row that a `v-for` shows for an array of objects is a view of its own, so a change to one object draws only its row again. `ref({ name: '' })` with no type written gets a class named after the ref.

TypeScript takes an object for any type that asks for no more than it has. A class is only taken as itself, so an object of one interface where another is expected is refused. So are optional fields, methods, and an interface that extends another.

## Interfaces that components share

An interface that several components use goes in a `.ts` file that they import, and becomes a Swift file of its own in `Models/`, next to the components in `Views/`:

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
// Models/Message.swift
@Observable
final class Message {
    var id: Int
    var subject: String
    var isRead: Bool
}

// Views/InboxRow.swift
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
