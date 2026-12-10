---
title: 'Strings and numbers'
description: 'trim, includes, Number(), toFixed and Math.round give in Swift what they give in JavaScript.'
---

# Strings and numbers

The methods a form and a search live on keep what they do in JavaScript:

```ts
const bill = ref('')
const percent = ref(15)

const amount = computed(() => Number(bill.value))
const isValid = computed(() => bill.value.trim() !== '' && !isNaN(amount.value))
const tip = computed(() => (amount.value * percent.value) / 100)
```

```vue
<Text :text="`Tip ${tip.toFixed(2)} at ${percent}%, on ${amount}`" />
```

```swift
private var amount: Double {
    Double(parsing: bill)
}

private var isValid: Bool {
    bill.trimmed != "" && !amount.isNaN
}

private var tip: Double {
    amount * Double(percent) / 100.0
}

Text(verbatim: "Tip \(tip.fixed(2)) at \(percent)%, on \(amount.text)")
```

In the generated Swift, `amount` and `isValid` also keep their last value, since they parse and trim. `tip` is plain arithmetic and is worked out each time it is read. [Cached computed values](/guide/reactivity#cached-computed-values)

## Where Swift answers differently

Swift's own functions answer differently at the edges, so a file that needs one of these ends with it, in an extension that is private to that file:

| JavaScript            | Swift                   | Where Swift alone would differ                                               |
| --------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `` `${amount}` ``     | `amount.text`           | `86.0` for `86`, `1e-07` for `1e-7`, an exponent from 1e16 up                |
| `amount.toFixed(2)`   | `amount.fixed(2)`       | `0.12` for `(0.125).toFixed(2)`, which is `0.13`: a half goes to the even    |
| `Number(text)`        | `Double(parsing: text)` | no number for `''` and for `' 12 '`, which are 0 and 12, and one for `'nan'` |
| `Math.round(amount)`  | `amount.roundedHalfUp`  | `-3` for `Math.round(-2.5)`, which is `-2`                                   |
| `text.trim()`         | `text.trimmed`          | a byte order mark kept, and a next-line character taken out                  |
| `text.includes(part)` | `text.includes(part)`   | `false` when `part` is empty                                                 |

`toUpperCase` and `toLowerCase` are `uppercased(with: nil)` and `lowercased(with: nil)`, in no language in particular, as in JavaScript. `startsWith` and `endsWith` are `hasPrefix` and `hasSuffix`, `Math.floor`, `Math.ceil` and `Math.trunc` are `rounded(.down)`, `rounded(.up)` and `rounded(.towardZero)`, and `Math.abs` is `abs`. A test compiles the helpers and compares each with what Node gives over a table of values, the rounding cases among them.

A number that only ever holds integers is still an `Int`, and is written as text and rounded with nothing added.

## Text as written

A string literal given to SwiftUI's `Text` is a localization key and is read as Markdown, and a number interpolated into it is formatted for the locale: `Text("\(2026)")` shows `2,026`. None of that is in the source, so Typewing emits `Text(verbatim:)`, which shows the string as it is.
