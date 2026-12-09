---
title: 'Components'
description: 'Props become constants of the view, events become closures, and an import becomes a view inside another.'
---

# Components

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

## Props and events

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

## Imports

`build` follows imports, so `Checklist.vue` alone brings `ChecklistItem.vue` with it. Compile the components of an app together: `position` is an `Int` because every `:position` that is given is one, and what `toggle` hands over is typed by every `emit`.

## What a prop can be

Props and events are declared with their types. An object is a prop, or the value of an event, when its interface is in [a file that both components import](/guide/objects-and-functions). A prop that may be missing, a default, slots and `v-model` on a component are refused for now. So is a `watchEffect` that raises an event: it would raise it again whenever anything it could read changes, which is more often than Vue does. A `watch` raises it exactly when its source changes.
