---
title: 'Inputs'
description: 'v-model on an Input or a Toggle becomes a binding.'
---

# Inputs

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
