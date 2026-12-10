---
title: 'Components'
description: 'Props become constants of the view, events become closures, and an import becomes a view inside another.'
---

# Components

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

## Defaults

A prop with a default may be left out. Vue writes the default in two ways, and both compile:

```vue
<script setup lang="ts">
const { step = 1, label = 'Count' } = defineProps<{ step?: number; label?: string }>()
</script>
```

```vue
<script setup lang="ts">
const props = withDefaults(defineProps<{ rate?: number; marks?: string[] }>(), {
  rate: 1,
  marks: () => ['*', '*'],
})
</script>
```

```swift
var step: Int = 1
var label: String = "Count"
var rate: Double = 1.0
var marks: [String] = ["*", "*"]
```

```kotlin
step: Long = 1L,
label: String = "Count",
rate: Double = 1.0,
marks: List<String> = listOf<String>("*", "*"),
```

A destructured prop is read by its name, in the script and in the template. A default is a literal or an array of literals. Vue asks for an array default in `withDefaults` as a function that returns it. The default counts when a number is typed: `rate` is a `Double` because one component gives it `1.5`, and `step` stays an `Int` because `1` and every `:step` given are whole.

A default that reads anything, an object default, a renamed destructured prop and an optional prop without a default are refused.

## v-model on a component

`defineModel` declares a prop that the component assigns. The parent gives it a place with `v-model`, or with `v-model:name` for a named model:

```vue
<!-- Counter.vue -->
<script setup lang="ts">
const count = defineModel<number>({ required: true })
const { step = 1 } = defineProps<{ step?: number }>()

function decrement() {
  if (count.value - step >= 0) count.value -= step
}
</script>

<!-- Booking.vue -->
<Counter v-model="nights" :step="7" />
<NameField v-model:name="stay.guest" />
```

```swift
struct Counter: View {
    @Binding var modelValue: Int
    var step: Int = 1

    private func decrement() {
        if modelValue - step >= 0 {
            modelValue -= step
        }
    }
}

Counter(modelValue: $nights, step: 7)
NameField(name: $stay.guest)
```

```kotlin
@Composable
fun Counter(
    modelValue: Long,
    onModelValueChange: (Long) -> Unit,
    step: Long = 1L,
)
```

The place is a ref, a field of a ref or of a reactive object, or a model of the parent. Assigning the model assigns it, and a `watch` or a `computed` in the child sees the value the parent holds. In Compose, the parent gives the value and a function that assigns its place. A number has the same type on both sides: a child that halves its model makes the parent's ref a `Double`.

Vue hands the new value to the child only once the parent holds it, so a read right after an assignment still sees the old one. Such a read is refused: keep the new value in a variable. Giving `:modelValue` and `@update:modelValue` by hand, a model with a `default`, modifiers, and `push` or `splice` on a model are refused.

## reactive

`reactive` holds an object that the script reads and writes through its fields, with no `.value`:

```vue
<script setup lang="ts">
import { reactive } from 'vue'

const stay = reactive({ guest: 'Ana', guests: 2, breakfast: true })

function reset() {
  stay.guests = 1
}
</script>
```

```swift
@State private var stay: Stay = Stay(guest: "Ana", guests: 2, breakfast: true)
```

It compiles as a `ref` of the same object does. `reactive` of an array or of any other value, a `reactive` declared with `let`, and watching the whole object are refused.

## What a prop can be

Props and events are declared with their types. An object is a prop, or the value of an event, when its interface is in [a file that both components import](/guide/objects-and-functions). Slots are refused for now. So is a `watchEffect` that raises an event: it would raise it again whenever anything it could read changes, which is more often than Vue does. A `watch` raises it exactly when its source changes.
