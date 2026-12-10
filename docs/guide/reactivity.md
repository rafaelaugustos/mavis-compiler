---
title: 'Computed values, watchers and effects'
description: 'computed becomes a computed property, cached when it is worth it, and watch and watchEffect become onChange.'
---

# Computed values, watchers and effects

A `computed` becomes a computed property of the view, and a `watch` becomes an `onChange` on its root:

```ts
const score = ref(0)
const best = ref(0)
const trend = ref('Steady')

const isWinning = computed(() => score.value >= 3)

watch(score, (value, previous) => {
  trend.value = value > previous ? 'Up' : 'Down'
  if (value > best.value) best.value = value
})
```

```swift
@State private var score: Int = 0
@State private var best: Int = 0
@State private var trend: String = "Steady"

private var isWinning: Bool {
    score >= 3
}

var body: some View {
    VStack(spacing: 0) {
        …
    }
    .onChange(of: score) { previous, value in
        trend = value > previous ? "Up" : "Down"
        if value > best {
            best = value
        }
    }
}
```

## Cached computed values

A computed value that does more than compare, add or read a field, such as going through an array, calling a function or parsing a number, keeps its last value, as a Vue `computed` does. SwiftUI keeps it in a `MvComputed` box and works it out again only when a state, prop or computed value it reads changes, or a field of an object it read changes. An array counts as changed when it is replaced or edited, not when another view is drawn:

```swift
@State private var totalCache = MvComputed<Double>()
private var total: Double {
    totalCache.value(of: [MvSame(expenses)], observing: true) { expenses.reduce(0.0) { sum, expense in sum + expense.amount } }
}
```

A computed value that only compares, adds or reads a field, as `isWinning` above, stays a plain computed property: working it out again costs less than checking whether it changed. Compose holds every `computed` in a `derivedStateOf`, which recomputes when a state it read changes.

## Watchers

`watch` takes a ref, a computed value or a getter, and `{ immediate: true }` becomes `initial: true`. `onChange` hands its closure the previous value first, so the two names change places. An array is watched with `{ deep: true }`, which is the only way Vue sees a `push`.

An immediate watcher, or an effect, that reads only the component's own state runs before the first frame, so the first frame already shows what it sets. Compose runs it in the state holder's `init`. There, one that raises an event, sends a request, changes what it reads or reads a value only known while the component is drawn waits for the first frame.

## Several sources

Several sources become one `onChange`, so that the callback runs once however many of them changed together. A `watchEffect` is an `onChange` of everything its function reads, run once at the start:

```ts
watchEffect(() => {
  greeting.value = form.value.newsletter ? `${form.value.name}, subscribed` : form.value.name
})

watch([() => form.value.name, () => address.value.city], ([name, city]) => {
  saved.value = false
  address.value.notes.push(`${name} in ${city}`)
})
```

```swift
.onChange(of: [form.name, address.city] as [AnyHashable]) {
    let name = form.name
    let city = address.city
    saved = false
    address.notes.append("\(name) in \(city)")
}
.onChange(of: [form.newsletter, form.name] as [AnyHashable], initial: true) {
    greeting = form.newsletter ? "\(form.name), subscribed" : form.name
}
```

## Effects

Vue finds out what an effect reads while it runs, and SwiftUI has to be told beforehand, so the effect is given everything it could read. That makes it run at least as often as in Vue, and running again changes nothing unless the effect changes what it reads. One that does is refused:

```ts
watchEffect(() => {
  count.value++
})
```

```
src/Counter.vue:6:1: error: An effect that changes what it reads is not supported yet, and this one changes count [unsupported-effect]
```
