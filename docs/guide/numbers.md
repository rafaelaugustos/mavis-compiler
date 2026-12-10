---
title: 'Numbers'
description: 'A number that only ever holds integers is an Int, and any other is a Double.'
---

# Numbers

JavaScript has one number type and Swift has several. Mavis Compiler holds a state as an `Int` when its initial value and every value assigned to it are integers, and as a `Double` otherwise. Where the two meet, it converts:

```ts
const count = ref(0)
const ratio = ref(1)

function scale() {
  count.value++
  ratio.value /= 2
  ratio.value = ratio.value * count.value
}
```

```swift
@State private var count: Int = 0
@State private var ratio: Double = 1.0

private func scale() {
    count += 1
    ratio /= 2.0
    ratio = ratio * Double(count)
}
```

The same goes for a computed value, for the elements of an array, for the item of a `v-for`, and for a field, a parameter and the result of a function. A length and a position are always integers:

```ts
const sizes = ref([36, 38])
const prices = ref([9.5])
const largest = ref(0)

const share = computed(() => largest.value / sizes.value.length)

function add() {
  sizes.value.push(largest.value + 2)
  prices.value = sizes.value
}
```

```swift
@State private var sizes: [Int] = [36, 38]
@State private var prices: [Double] = [9.5]
@State private var largest: Int = 0

private var share: Double {
    Double(largest) / Double(sizes.count)
}

private func add() {
    sizes.append(largest + 2)
    prices = sizes.map { Double($0) }
}
```

## Remainder

Vue and React preserve JavaScript remainder semantics. `-5 % 3` yields `-2`, `5.5 % 2` yields `1.5`, and a zero divisor produces `NaN`. Dart uses Euclidean modulo, so `-5 % 3` yields `1`. Both native backends follow the authored language.

A remainder is an integer (`Int` in Swift, `Long` in Kotlin) when its divisor is a nonzero integer literal and its dividend is an integer that cannot be negative: a non-negative literal, a length, the counter of a loop that starts at zero or above and only counts up, a constant set from one of these, or a sum, product or remainder of them. Then it can be neither `NaN` nor `-0`, and integer arithmetic gives JavaScript's answer. Any other remainder is a `Double`, worked out as JavaScript does.

```ts
for (let i = 0; i < 2000; i++) {
  const base = i % 12
  rows.push(names[base] ?? '')
}
```

Here `base` is an `Int`. With `let i = -1`, or a divisor held in a variable, it would be a `Double`.
