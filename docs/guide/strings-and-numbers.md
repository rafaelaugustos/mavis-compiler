---
title: 'Strings and numbers'
description: 'trim, includes, split, Number(), toFixed, Math.round and Math.max give in Swift what they give in JavaScript.'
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
| `text.split(', ')`    | `text.mvSplit(", ")`    | empty pieces dropped, and an accent taken as part of the letter before it    |
| `Math.max(a, b)`      | `mvMax(a, b)`           | `-0.0` for `max(0.0, -0.0)`, and `1.0` for `max(1, .nan)`, which is `NaN`    |
| `Math.min(a, b)`      | `mvMin(a, b)`           | `0.0` for `min(0.0, -0.0)`, which is `-0`, and `1.0` for `min(1, .nan)`      |

`toUpperCase` and `toLowerCase` are `uppercased(with: nil)` and `lowercased(with: nil)`, in no language in particular, as in JavaScript. `startsWith` and `endsWith` are `hasPrefix` and `hasSuffix`, `Math.floor`, `Math.ceil` and `Math.trunc` are `rounded(.down)`, `rounded(.up)` and `rounded(.towardZero)`, and `Math.abs` is `abs`. A test compiles the helpers and compares each with what Node gives over a table of values, the rounding cases among them.

A number that only ever holds integers is still an `Int`, and is written as text and rounded with nothing added. `Math.max` and `Math.min` of integers are `Swift.max` and `Swift.min`, and an `Int` too. Kotlin's `maxOf` and `minOf` already give what JavaScript gives. `Math.max` and `Math.min` take two numbers or more, written one by one. A spread and a single number are refused for now.

## Splitting and slicing

`split` takes a separator written in place as a string. It finds the separator among the UTF-16 code units, as JavaScript does, and keeps the empty pieces: `'a,,b'.split(',')` is `['a', '', 'b']`, and `''.split(',')` is `['']`. `split('')` cuts a string into code units, which can leave half of a character, so it is refused. So is a limit, for now.

`slice(start, end)` on a string counts UTF-16 code units, as `.length` does. It can cut a character such as `😀` in half. Compose keeps that half, as JavaScript does. A Swift string cannot hold it, so SwiftUI refuses `slice` on a string:

```
src/Initials.vue:6:3: error: slice on a string can cut a character that takes two UTF-16 code units in half, which a Swift string cannot hold [unsupported-slice]
```

## Text as written

A string literal given to SwiftUI's `Text` is a localization key and is read as Markdown, and a number interpolated into it is formatted for the locale: `Text("\(2026)")` shows `2,026`. None of that is in the source, so Mavis Compiler emits `Text(verbatim:)`, which shows the string as it is.
