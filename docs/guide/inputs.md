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

## Multiline text

`TextArea` edits a string containing line breaks. Edits update the binding as you type. Give it a `placeholder` to describe the empty field. It uses SwiftUI `TextEditor` and a multiline Compose text field.

::: code-group

```vue [Vue]
<TextArea v-model="draft" placeholder="Reading notes" />
```

```tsx [React]
<TextArea value={draft} onChange={setDraft} placeholder="Reading notes" />
```

```dart [Dart]
TextArea(value: draft, onChange: (text) => draft = text, placeholder: 'Reading notes')
```

:::

## Keyboard focus and growing fields

`Input` and `TextArea` accept `focused`, `focus` and `blur`. Change the Boolean to request or clear native focus. Mirror native focus changes into the same state so a tap or keyboard traversal keeps it in sync. Clearing focus dismisses the editing keyboard on mobile. Use the remaining row of a grid for the list and an automatic row for the composer. The native screen adjusts the available area as the keyboard opens.

::: code-group

```vue [Vue]
<TextArea
  v-model="draft"
  :focused="editing"
  @focus="editing = true"
  @blur="editing = false"
  min-lines="1"
  max-lines="4"
  placeholder="Message"
/>
<Button text="Compose" @click="editing = true" />
```

```tsx [React]
<TextArea
  value={draft}
  onChange={setDraft}
  focused={editing}
  onFocus={() => setEditing(true)}
  onBlur={() => setEditing(false)}
  minLines={1}
  maxLines={4}
  placeholder="Message"
/>
```

```dart [Dart]
TextArea(value: draft, onChange: (text) => draft = text, focused: editing,
  onFocus: () => editing = true, onBlur: () => editing = false,
  minLines: 1, maxLines: 4, placeholder: 'Message')
```

:::

For a growing `TextArea`, give `minLines` or `maxLines` as positive integer literals. With only a maximum, the field starts at one line. With only a minimum it can continue growing. At the maximum, further lines scroll inside the field. A fixed height supplied by the parent constrains the field. [Messenger example](/guide/messenger)

## Disabled buttons and toolbar actions

`Button` and `Action` accept a Boolean `disabled` value. The default is `false`. When it becomes true, the control reflects that state visually and in accessibility and suppresses its click handler. Both controls can follow the same validation rule.

::: code-group

```vue [Vue]
<Button text="Save" :disabled="unchanged" @click="save" />
<!-- Inside Toolbar -->
<Action text="Save note" :disabled="unchanged" @click="save" />
```

```tsx [React]
<Button text="Save" disabled={unchanged} onClick={save} />
<Action text="Save note" disabled={unchanged} onClick={save} />
```

```dart [Dart]
Button('Save', disabled: unchanged, onClick: save),
Action(text: 'Save note', disabled: unchanged, onClick: save),
```

:::

[Screen search](/guide/search) · [DatePicker](/guide/dates) · [Full Library example](/guide/library)

[HTTP and typed JSON](/guide/http) · [Forms, keyboard actions and validation](/guide/forms)
