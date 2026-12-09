---
title: 'Conditions and lists'
description: 'v-if, v-else, v-show and v-for become if, else and ForEach.'
---

# Conditions and lists

`v-if`, `v-else-if` and `v-else` become one `if`, and `v-for` becomes a `ForEach`. Each of them also goes on a `<template>` that wraps several elements.

```vue
<Label v-if="isEmpty" text="Nobody yet" />
<template v-else>
  <Label :text="`${count} invited`" />
  <Label v-for="(guest, index) in guests" :key="index" :text="`${index + 1}. ${guest}`" />
</template>
<StackLayout v-for="name in waiting" :key="name" orientation="horizontal">
  <Label :text="name" />
  <Button text="Seat" @tap="guests.push(name)" />
</StackLayout>
```

```swift
if isEmpty {
    Text(verbatim: "Nobody yet")
} else {
    Text(verbatim: "\(count) invited")
    ForEach(Array(guests.enumerated()), id: \.offset) { index, guest in
        Text(verbatim: "\(index + 1). \(guest)")
    }
}
ForEach(waiting, id: \.self) { name in
    HStack(spacing: 0) {
        Text(verbatim: name)
        Button {
            guests.append(name)
        } label: {
            Text(verbatim: "Seat")
        }
    }
}
```

Vue tells the elements of a list apart by their `:key`, and by their position when there is none. `ForEach` is given the same identity: `id: \.self` when the key is the item, `id: \.id` when it is a field of the item, and the position otherwise. Any other key is refused for now.

## Counting with v-for

`v-for` also takes a number, and goes over the whole numbers from 1 to it, as Vue does:

```vue
<Button v-for="star in stars" :key="star" :text="symbol(star)" @tap="rate(star)" />
```

```swift
ForEach(1..<stars + 1, id: \.self) { star in
    Button {
        rate(star)
    } label: {
        Text(verbatim: symbol(star))
    }
}
```

## Hidden with v-show

NativeScript collapses an element whose `v-show` is false, so that it takes no room. On screen that is the element inside an `if`, and that is what `v-show` becomes.

## A condition is a boolean

A condition has to be a boolean. JavaScript also takes a number, a string or an array there, and Typewing does not guess what was meant:

```vue
<Label v-if="items.length" :text="`${items.length} items`" />
<Label v-if="note" :text="note" />
```

```
src/Cart.vue:10:18: error: A condition has to be a boolean for now, and this is a number [unsupported-condition]
src/Cart.vue:11:18: error: A condition has to be a boolean for now, and this is a string [unsupported-condition]
```

Written as `items.length > 0` and `note !== ''`, both compile.
