---
title: 'Records'
description: 'Record<string, T> as a dictionary that keeps its keys in order: reading a key, adding and deleting one, going over the keys, and showing them in a list.'
---

# Records

A `Record<string, T>`, or a type written as `{ [key: string]: T }`, is an object used as a dictionary. Its keys are strings, kept in the order each was first given a value, as JavaScript keeps them:

```ts
const counts = ref<Record<string, number>>({ tea: 2 })

function add(kind: string) {
  counts.value[kind] = (counts.value[kind] ?? 0) + 1
}

function forget(kind: string) {
  delete counts.value[kind]
}

function total(): number {
  let sum = 0
  for (const [, amount] of Object.entries(counts.value)) sum += amount
  return sum
}
```

```swift
@State private var counts: MvMap<Double> = MvMap<Double>([("tea", 2.0)])

private func add(_ kind: String) {
    counts[kind] = (counts[kind] ?? 0.0) + 1.0
}

private func forget(_ kind: String) {
    counts[kind] = nil
}
```

```kotlin
var counts: Map<String, Double> by mutableStateOf(mapOf<String, Double>("tea" to 2.0))

fun add(kind: String) {
    this.counts = this.counts + (kind to ((this.counts[kind] ?: 0.0) + 1.0))
}
```

Swift's `Dictionary` has no order, so a file that uses a record brings `MvMap`, a dictionary that keeps the order of its keys. Kotlin's `mapOf` and `+` already keep it. The value of a record cannot be missing itself, so `Record<string, T | null>` is refused.

## Reading a key

A record may not have the key, and JavaScript gives `undefined` then. TypeScript types `counts[kind]` as a number anyway, unless `noUncheckedIndexedAccess` is on, so the compiler takes the read as a value that may be missing. Say what to take instead with `??`, or check first:

```ts
const tea = counts.value['tea'] ?? 0
const has = 'tea' in counts.value
const amount = 'tea' in counts.value ? counts.value['tea']! : 0
```

`counts.value[kind] += 1` and `counts.value[kind]++` are refused: on a missing key JavaScript makes it `NaN`. Write `counts.value[kind] = (counts.value[kind] ?? 0) + 1`.

## Writing one

`{}`, `{ tea: 2 }`, `{ [name]: 1 }` and `{ ...counts, tea: 0 }` make a record where one is expected. A spread record gives its keys in its order, and a key written again keeps its place and takes the new value, as in JavaScript. That is how a React state changes one key:

```tsx
const [votes, setVotes] = useState<Record<string, number>>({})

function vote(name: string) {
  setVotes({ ...votes, [name]: (votes[name] ?? 0) + 1 })
}
```

## Going over the keys

`for…in` goes over the keys, `Object.keys` and `Object.values` give them as arrays, and `Object.entries` gives each key with its value in a `for…of`:

```ts
for (const kind in counts.value) lines += kind + '\n'
for (const [kind, amount] of Object.entries(counts.value)) sum += amount
const kinds = computed(() => Object.keys(counts.value).join(', '))
```

A loop over `Object.entries` reads the value of each key as it goes, so it cannot change the record it goes over: collect the changes, then make them after the loop.

## Showing a record

In Vue, `v-for` goes over a record as it does in Vue, the value first and then its key. In React, `Object.entries(record).map` does the same:

```vue
<Text v-for="(amount, kind) in counts" :key="kind" :text="kind + ': ' + amount" />
```

```tsx
{
  Object.entries(votes).map(([name, count]) => <Text key={name}>{name + ': ' + count}</Text>)
}
```

## From JSON and storage

A record in a model is read from JSON and stored as a JSON object. JSON gives no order to the keys of an object in Swift, so a record read there has its keys sorted. In Compose they keep the order of the JSON.

A record is a value of its own in Swift and Kotlin and shared in JavaScript, as [an array is](/guide/variables-and-arrays#an-array-is-shared). Once a component changes a record in place, it cannot also store one that something else already holds: write a new one, as in `{ ...record }`.
