# DatePicker

Use `DatePicker` to edit a calendar day. Supply a string `label` and bind a string in `YYYY-MM-DD` form, for example `2028-02-29`. The day has no time of day or timezone field. The same string represents February 29 on a device in Tokyo or in Los Angeles.

::: code-group

```vue [Vue]
<DatePicker v-model="due" label="Due date" />
```

```tsx [React]
<DatePicker value={due} onChange={setDue} label="Due date" />
```

```dart [Dart]
DatePicker(value: due, onChange: (day) => due = day, label: 'Due date')
```

:::

Initialize `due` with `ref('2028-02-29')` in Vue, `useState('2028-02-29')` in React or `String due = '2028-02-29'` in Dart. An empty or invalid value opens the calendar on the device’s current day. **Done** writes the selected day, while **Cancel** or dismissing the calendar preserves the previous value.

SwiftUI presents its native graphical `DatePicker`. Android and Compose Desktop present a Material date picker dialog. Bind a [stored value](/guide/storage) to keep the day across launches.
