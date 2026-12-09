---
title: 'Layout and style'
description: 'Layouts place their children as NativeScript does, and scoped CSS becomes modifiers.'
---

# Layout and style

A NativeScript layout and a SwiftUI stack do not place their children the same way, so every view is written with the modifiers that make it stand where NativeScript puts it. The styles come from the classes of a `<style scoped>` block, from rules for a tag, and from the element's own attributes.

```vue
<template>
  <StackLayout class="screen">
    <Label text="Team plan" class="title" />
    <GridLayout columns="*, auto" class="card">
      <Label col="0" text="Pay by the year" />
      <Switch col="1" v-model="isYearly" />
    </GridLayout>
    <Button text="Continue" class="primary" @tap="confirm" />
  </StackLayout>
</template>

<style scoped>
.screen {
  padding: 20;
  background-color: #f2f2f7;
}
.title {
  font-size: 30;
  font-weight: bold;
}
.card {
  background-color: white;
  border-radius: 14;
  padding: 10 16;
  margin: 16 0;
}
.primary {
  color: white;
  background-color: #007aff;
  border-radius: 12;
  padding: 14 0;
}
</style>
```

```swift
VStack(spacing: 0) {
    Text(verbatim: "Team plan")
        .font(.system(size: 30, weight: .bold))
        .lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
    HStack(spacing: 0) {
        Text(verbatim: "Pay by the year")
            .lineLimit(1)
            .frame(maxWidth: .infinity, alignment: .leading)
        Toggle(isOn: $isYearly) {}
            .labelsHidden()
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 10)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(.white)
    .clipShape(.rect(cornerRadius: 14))
    .padding(.vertical, 16)
    Button {
        confirm()
    } label: {
        Text(verbatim: "Continue")
            .foregroundStyle(.white)
            .padding(.vertical, 14)
            .frame(maxWidth: .infinity)
            .background(Color(red: 0, green: 122 / 255, blue: 1))
            .clipShape(.rect(cornerRadius: 12))
    }
}
.padding(20)
.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
.background(Color(red: 242 / 255, green: 242 / 255, blue: 247 / 255))
```

## What NativeScript does unasked

What NativeScript does without being asked is written out, since SwiftUI does something else:

| NativeScript                                                     | SwiftUI                                                                 |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| A child stretches across its `StackLayout`                       | `.frame(maxWidth: .infinity, alignment: .leading)`                      |
| `horizontalAlignment="right"`: as wide as it needs, at the right | `.frame(maxWidth: .infinity, alignment: .trailing)` around it           |
| `width="120"`: that wide, in the middle                          | `.frame(width: 120)`, which the stack centers                           |
| A `Label` is one line, cut at its end                            | `.lineLimit(1)`, left out with `textWrap="true"`                        |
| A `Button` is pressed anywhere on it                             | its padding, frame and background are on its label                      |
| A layout holds its children from its top, or from its left       | `alignment: .top` or `.leading` on its frame                            |
| The root of a screen fills it                                    | `.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)`    |
| A `*` column takes what the others leave                         | `.frame(maxWidth: .infinity)` in an `HStack`                            |
| A row is as tall as its tallest child, which the others match    | `.fixedSize(horizontal: false, vertical: true)` on the row, when needed |

A `GridLayout` is one row of columns or one column of rows, each `*`, `auto` or a number of points, with one child in each. That covers a row with something at its end, and a screen with a header, a body that takes the rest, and a footer. With no rows and no columns, its children are one over another, each placed in the whole of it.

## Properties

These properties are read, in a stylesheet or as an attribute of an element:

| Stylesheet                                   | Attribute                                  | SwiftUI                                       |
| -------------------------------------------- | ------------------------------------------ | --------------------------------------------- |
| `width`, `height`                            | `width`, `height`                          | `.frame(width:height:)`                       |
| `horizontal-align`, `vertical-align`         | `horizontalAlignment`, `verticalAlignment` | the alignment of a frame as large as the room |
| `margin`, `margin-top` and the other sides   | `margin`, `marginTop`, …                   | `.padding()` outside the background           |
| `padding`, `padding-top` and the other sides | `padding`, `paddingTop`, …                 | `.padding()` inside it                        |
| `background-color`                           | `backgroundColor`                          | `.background()`                               |
| `border-radius`                              | `borderRadius`                             | `.clipShape(.rect(cornerRadius:))`            |
| `opacity`                                    | `opacity`                                  | `.opacity()`                                  |
| `color`                                      | `color`                                    | `.foregroundStyle()`                          |
| `font-size`, `font-weight`                   | `fontSize`, `fontWeight`                   | `.font(.system(size:weight:))`                |
| `text-align`, on a `Label`                   | `textAlignment`                            | the alignment of its frame, and of its lines  |
| `white-space`, on a `Label`                  | `textWrap`                                 | `.lineLimit(1)` or none                       |

A length is a number of points, as NativeScript reads a number with no unit. A color is hexadecimal with three, four, six or eight digits, `rgb()`, `rgba()` or a basic name. The rules for a tag come first, the rules for its classes over them, and its attributes over both.

A component is laid out for the room it has where it is shown: one that a `StackLayout` holds stretches across it, and one that nothing shows fills the screen. A component shown in two kinds of place, across a layout in one and along it in another, is refused for now.

## Refused

Refused, each at its line: a `<style>` block that is not `scoped` or not plain CSS, selectors other than a class or a tag, `@media` and other at-rules, a class with no rule in the component, `:class` and any style that is worked out, lengths in `px` or `%`, a `GridLayout` with both rows and columns, two children in one row or one column of a grid that has several, and the properties not listed.
