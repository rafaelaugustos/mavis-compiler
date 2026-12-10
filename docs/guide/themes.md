---
title: 'Themes and dark mode'
description: 'Custom properties as design tokens, a theme every component reads, and colors that change when the system is dark.'
---

# Themes and dark mode

An app follows the system when it turns dark, and back, while it runs. What a stylesheet leaves to the platform changes on its own: the text, what is behind a screen, and what can be pressed. A color a stylesheet gives can be given another one for when the system is dark.

## Custom properties

A stylesheet declares custom properties in `:root`, and reads them with `var()`, with what to take when one is not declared after a comma. A color, a length, a number: any value is written once and read wherever it is the same.

```vue
<style scoped>
:root {
  --surface: #f2f4f7;
  --ink: #1d2330;
  --space: 16;
}

.card {
  background-color: var(--surface);
  padding: var(--space);
}

.title {
  color: var(--ink, black);
}
</style>
```

## When the system is dark

`@media (prefers-color-scheme: dark)` gives custom properties another value, and a rule another color, when the system is dark. Every color that reads them changes with the system:

```css
@media (prefers-color-scheme: dark) {
  :root {
    --surface: #1f2430;
    --ink: #e8ecf3;
  }

  .badge {
    background-color: #3a2f12;
  }
}
```

As in CSS, a rule written after another that selects the same views wins, so a rule of `prefers-color-scheme: dark` comes after the one it changes. Only colors change: a length that is another when the system is dark is refused, and so is a color given only when it is dark, with none for when it is light. Other media queries are not supported yet.

| Target          | A color with a dark shade                              |
| --------------- | ------------------------------------------------------ |
| SwiftUI         | `Color(light:dark:)`, a dynamic `UIColor` or `NSColor` |
| Jetpack Compose | `isSystemInDarkTheme()`, read where the color is used  |

On Android the app draws its own background and text in the colors of the system's mode, and the icons of the status bar follow it. On iOS and on a Mac, SwiftUI does that already.

## The theme of an app

`theme` in `mavis.json` names a CSS file whose custom properties every stylesheet of the app reads, as design tokens: Vue's `<style>` blocks, the CSS files of React components, and the stylesheets of Dart components.

```json [mavis.json]
{
  "identifier": "com.example.shop",
  "theme": "src/theme.css"
}
```

```css [src/theme.css]
:root {
  --accent: #2563a8;
  --surface: #f2f4f7;
  --space: 16;
}

@media (prefers-color-scheme: dark) {
  :root {
    --accent: #7aa7e6;
    --surface: #1f2430;
  }
}
```

The theme holds custom properties only: the styles of a component stay in it. A component that declares one in its own `:root` gives it its own value.
