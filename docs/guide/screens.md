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

Bind `Navigation` to a list of string or numeric IDs. The first `Screen` is the root. Repeat a second `Screen` over the same list to describe a destination. Appending an ID opens it. Back removes the last ID and restores the previous screen, including its local state and scroll position.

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
import { Button, Navigation, Screen, Text, Toolbar } from '@rafaelaugusto/typewing-react/ui'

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
import 'package:typewing/typewing.dart';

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

SwiftUI uses `NavigationStack(path:)` and the system Back control on iOS and macOS. Compose supplies a Back button, handles Android system Back, and accepts Escape on desktop.

Each stack declares one destination screen for its ID type. The screen can pass that ID to another component as a prop. Expenses uses it to look up the current expense in the full list, so paying an item keeps its detail visible even when the root list filters out paid expenses. [Expenses source for all three languages](https://github.com/rafaelaugustos/typewing/tree/main/examples/expenses)
