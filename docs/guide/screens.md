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

`Icon` takes a semantic name, width and height. Available names are `add`, `close`, `check-circle`, `circle`, `bookmark`, `edit` and `star`. SwiftUI maps these to SF Symbols and Compose draws the corresponding vector. A toolbar action can also display text on platforms without a corresponding graphic. Multi-screen routing is still outside the supported subset.
