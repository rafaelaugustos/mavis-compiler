# Forms and validation

Place `Form` inside a screen. Group fields and actions with direct `Section` children. Each section has a string `title` and can contain fields, text, buttons or conditions. The Apple targets generate SwiftUI `Form` and `Section`. Compose uses a scrollable layout, accessible headings and Material fields.

::: code-group

```vue [Vue]
<Form>
  <Section title="Account">
    <Input v-model="email" keyboard="email" placeholder="Email" :error="emailError" />
    <Input v-model="password" secure placeholder="Password" submit-label="send" @submit="save" />
    <Button :disabled="saving" @click="save">Save</Button>
  </Section>
</Form>
```

```tsx [React]
<Form>
  <Section title="Account">
    <Input
      value={email}
      onChange={setEmail}
      keyboard="email"
      placeholder="Email"
      error={emailError}
    />
    <Input
      value={password}
      onChange={setPassword}
      secure
      placeholder="Password"
      submitLabel="send"
      onSubmit={save}
    />
    <Button disabled={saving} onClick={save}>
      Save
    </Button>
  </Section>
</Form>
```

```dart [Dart]
Form(children: [
  Section(title: 'Account', children: [
    Input(value: email, onChange: (value) => email = value,
        keyboard: 'email', placeholder: 'Email', error: emailError),
    Input(value: password, onChange: (value) => password = value,
        secure: true, placeholder: 'Password', submitLabel: 'send', onSubmit: save),
    Button('Save', disabled: saving, onClick: save),
  ]),
])
```

:::

## Input

| Option                                   | Behaviour                                                                                                                                                        |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` and `onChange`, or Vue `v-model` | The single-line editable value is always a string.                                                                                                               |
| `placeholder`                            | The field's prompt.                                                                                                                                              |
| `secure`                                 | Masks typed text with a native password control or password transformation.                                                                                      |
| `keyboard`                               | `text`, `email`, `number` or `decimal` requests the mobile input layout. Desktop uses the attached keyboard. Validate the text before converting it to a number. |
| `submitLabel`                            | `done`, `go`, `next`, `search` or `send` for the software keyboard action where the platform provides one.                                                       |
| `onSubmit` or Vue `@submit`              | Runs the handler for Return or the IME action. Include a visible submit button for pads without Return.                                                          |
| `error`                                  | A nonempty string displays a field-specific validation message. An empty string clears it.                                                                       |

For a server validation error, route the `fieldError(field, message)` callback into the corresponding field's error state. In `start` clear previous messages. Leave edits in place after a failed save, and close or refresh the screen only in `success`. [HTTP requests and field errors](/guide/http)

## Progress

Use `Progress` for an operation with an unknown duration. The optional string `label` names the activity. Pair it with the same loading flag you clear on success or error.

::: code-group

```vue [Vue]
<Progress v-if="loading" label="Loading books" />
```

```tsx [React]
{
  loading && <Progress label="Loading books" />
}
```

```dart [Dart]
if (loading) Progress(label: 'Loading books')
```

:::
