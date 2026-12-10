# Layout and style

`Column` and `Row` lay out children in order, with zero spacing by default. Set `spacing="6"` to leave six logical units between adjacent children. `Stack axis="horizontal"` is the explicit-axis variant. `Box` overlays its children. `Grid` supports a single row of columns or a single column of rows, with `auto`, fixed lengths and equal flexible tracks (`1fr`). Use `col` or `row` to assign a child to a track.

```vue
<template>
  <Column class="card">
    <Text class="title">Shopping list</Text>
    <Grid columns="1fr auto">
      <Text col="0">Unpaid</Text>
      <Text col="1">3</Text>
    </Grid>
  </Column>
</template>

<style scoped>
.card {
  padding: 12 16;
  background-color: white;
  border-radius: 12;
}
.title {
  font-size: 18;
  font-weight: 600;
}
</style>
```

A child fills the available space across a stack by default. Along the stack it takes its natural size. Size, alignment, margin, padding, color, corner radius and font styles are resolved into the IR before native modifiers are generated. Sizes use logical units, expressed in points in SwiftUI and dp in Compose. Native text sizes use points and sp respectively. Classes override tag rules, and element attributes override both. The compiler reports unsupported selectors, CSS properties and grid arrangements at the source. A layout that changes with the width of the window, as a list beside its detail on an iPad, reads [`windowWidth()`](/guide/adaptive-layouts).

## Proportional maximum width

Use `max-width: 83%` in a stylesheet or `maxWidth="83%"` on an element. The value is a percentage from 0 through 100 of the available width. With a finite parent proposal, short content can hug its text and longer content can wrap at the cap. Set `textWrap` on text that should span lines. A horizontally unbounded container provides no proportional limit.

::: code-group

```vue [Vue]
<Text max-width="83%" text-wrap="true">{{ message.text }}</Text>
```

```tsx [React]
<Text maxWidth="83%" textWrap>
  {message.text}
</Text>
```

```dart [Dart]
Text(message.text, style: Style(maxWidth: '83%', textWrap: true))
```

:::
