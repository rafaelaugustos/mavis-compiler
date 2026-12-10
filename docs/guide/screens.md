# Screens and toolbars

`Navigation` holds the root `Screen`. A screen accepts a `Toolbar` and one content element. Each `Action` takes a title or semantic action, a `start` or `end` placement and a click handler. Vue conditions can show different actions as the screen changes.

```vue
<Navigation>
  <Screen>
    <Toolbar title="Expenses" large-title>
      <Action v-if="isAdding" action="close" placement="start" @click="close" />
      <Action v-if="isAdding" text="Save" placement="end" @click="save" />
      <Action v-else action="add" placement="end" @click="isAdding = true" />
    </Toolbar>
    <Scroll>
      <Column><Text>Expenses</Text></Column>
    </Scroll>
  </Screen>
</Navigation>
```

`Icon` takes a semantic name, width and height. Available names are `add`, `close`, `check-circle`, `circle`, `bookmark`, `edit` and `star`. SwiftUI maps these to SF Symbols and Compose draws the corresponding vector. A toolbar action can also display text on platforms without a corresponding graphic.

## Opening a detail screen

Bind `Navigation` to a list. The first child is the starting screen. Appending a value pushes a screen, which [slides in](/guide/transitions#screens). Back removes the last entry and reveals the previous screen with its local state and scroll position. For a single kind of detail, the path can be a list of string or numeric IDs.

::: code-group

```vue [Vue]
<script setup lang="ts">
import { ref } from 'vue'
const path = ref<number[]>([])
</script>

<template>
  <Navigation v-model="path">
    <Screen>
      <Toolbar title="Expenses" />
      <Button @click="path.push(2)">Open Groceries</Button>
    </Screen>
    <Screen v-for="id in path" :key="id">
      <Toolbar title="Expense details" />
      <Text>Expense {{ id }}</Text>
    </Screen>
  </Navigation>
</template>
```

```tsx [React]
import { useState } from 'react'
import { Button, Navigation, Screen, Text, Toolbar } from '@rafaelaugusto/mavis-compiler-react/ui'

export default function Expenses() {
  const [path, setPath] = useState<number[]>([])
  return (
    <Navigation path={path} onChange={setPath}>
      <Screen>
        <Toolbar title="Expenses" />
        <Button onClick={() => setPath((previous) => [...previous, 2])}>Open Groceries</Button>
      </Screen>
      {path.map((id) => (
        <Screen key={id}>
          <Toolbar title="Expense details" />
          <Text>Expense {id}</Text>
        </Screen>
      ))}
    </Navigation>
  )
}
```

```dart [Dart]
import 'package:mavis_compiler/mavis_compiler.dart';

class Expenses extends Component {
  List<int> path = [];

  @override
  View build() => Navigation<int>(
    path: path,
    onChange: (next) => path = next,
    children: [
      Screen(children: [
        Toolbar(title: 'Expenses'),
        Button('Open Groceries', onClick: () => path.add(2)),
      ]),
      for (final id in path)
        Screen(key: id, children: [
          Toolbar(title: 'Expense details'),
          Text('Expense $id'),
        ]),
    ],
  );
}
```

:::

SwiftUI uses `NavigationStack(path:)` and the system Back control on iOS and macOS. Compose supplies a Back button, handles Android system Back, and accepts Escape on desktop. While editing text, Android can use Back to dismiss the keyboard and leave text editing before it pops the screen. The toolbar Back button goes directly to the previous screen.

## Choosing between screen components

Use a route model when different entries should open different screens. In Expenses, each entry holds a screen name and a typed `Expense`. Selecting a row appends a detail entry. Choosing **Edit amount** on the detail screen appends an editor entry for that expense.

`ExpenseRoute` is an ordinary model. In TypeScript its `screen` field accepts `'detail' | 'edit'`. The Dart class uses a `String` for the same choice. The `expense` field in all three versions has type `Expense`.

| Frontend | Declare the path                                       | Push a route                                |
| -------- | ------------------------------------------------------ | ------------------------------------------- |
| Vue      | `const path = ref<ExpenseRoute[]>([])`                 | `path.value.push(route)`                    |
| React    | `const [path, setPath] = useState<ExpenseRoute[]>([])` | `setPath(previous => [...previous, route])` |
| Dart     | `List<ExpenseRoute> path = [];`                        | `path.add(route);`                          |

The destination declaration goes immediately after the starting screen inside `Navigation`. Each branch can render an inline `Screen` or import a component that has `Screen` as its root. Its props and events are checked just like those of any other component. The starting screen can also be an imported screen component.

::: code-group

```vue [Vue]
<template v-for="route in path">
  <ExpenseDetail
    v-if="route.screen === 'detail'"
    :expense-id="route.expense.id"
    :expenses="expenses"
    @edit="(expense) => showExpense('edit', expense)"
    @pay="pay"
  />
  <ExpenseEditor
    v-else
    :original-amount="route.expense.amount"
    @save="(value) => saveAmount(route.expense, value)"
    @cancel="goBack"
  />
</template>
```

```tsx [React]
{
  path.map((route) =>
    route.screen === 'detail' ? (
      <ExpenseDetail
        expenseId={route.expense.id}
        expenses={expenses}
        onEdit={(expense) => showExpense('edit', expense)}
        onPay={(expense) => setPaid(expense.id, true)}
      />
    ) : (
      <ExpenseEditor
        originalAmount={route.expense.amount}
        onSave={(value) => saveAmount(route, value)}
        onCancel={() => dismiss(route)}
      />
    ),
  )
}
```

```dart [Dart]
for (final route in path)
  if (route.screen == 'detail')
    ExpenseDetail(
      expenseId: route.expense.id,
      expenses: expenses,
      onEdit: (expense) => showExpense('edit', expense),
      onPay: (expense) => expense.isPaid = true,
    )
  else
    ExpenseEditor(
      originalAmount: route.expense.amount,
      onSave: (value) => saveAmount(route.expense, value),
      onCancel: goBack,
    ),
```

:::

Every path entry must produce exactly one screen. Finish a conditional declaration with a fallback. For a model path, the stack uses the route object's identity, so changing an expense field keeps its screen on the stack. Append a fresh route when opening another screen.

The editor owns its draft. Save sends the amount to the parent and removes the editor entry. Cancel and native Back discard the draft. Back from the detail screen returns to the filtered list with the current totals. [Complete Vue, React and Dart examples](https://github.com/rafaelaugustos/mavis-compiler/tree/main/examples/expenses)

A destination with its own accessible Back control can set `back-button-hidden` in Vue, `backButtonHidden` in React or `backButtonHidden: true` in Dart. Relay uses it on its thread while retaining the navigation path and Android system Back.
