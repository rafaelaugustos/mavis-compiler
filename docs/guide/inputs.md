---
title: 'Inputs'
description: 'v-model on a TextField or a Switch becomes a binding.'
---

# Inputs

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
