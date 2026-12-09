# List position and anchors

Each row in a `List` has a unique, stable string or numeric key. Use a database ID or a message ID that survives insertion and reordering. Dart names the same element `ListView`. Lists need a bounded viewport, such as a screen or the `*` row of a grid.

::: code-group

```vue [Vue]
<List
  initial-anchor="end"
  follow-end
  :scroll-to="pinned"
  scroll-align="center"
  :scroll-trigger="revision"
>
  <Text v-for="message in messages" :key="message.id">{{ message.text }}</Text>
</List>
```

```tsx [React]
<List initialAnchor="end" followEnd scrollTo={pinned} scrollAlign="center" scrollTrigger={revision}>
  {messages.map((message) => (
    <Text key={message.id}>{message.text}</Text>
  ))}
</List>
```

```dart [Dart]
ListView(initialAnchor: 'end', followEnd: true, scrollTo: pinned,
  scrollAlign: 'center', scrollTrigger: revision, children: [
    for (final message in messages) Text(message.text, key: message.id),
  ])
```

:::

| Option          | Behavior                                                                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `initialAnchor` | `start` (default) or `end`. The first nonempty layout opens at this edge.                                                                                                               |
| `followEnd`     | When enabled, newly appended rows stay in view if the reader was within 24 points of the end. Scrolling up preserves the current reading position.                                      |
| `scrollTo`      | A row key of the same type as the list identity. An existing target takes priority on first display. Changing it jumps to the matching row. An absent key leaves the viewport in place. |
| `scrollAlign`   | Place the target at `start` (default), `center` or `end`, limited by the scrollable extent.                                                                                             |
| `scrollTrigger` | Change this numeric value to repeat a jump, including to the same key.                                                                                                                  |

Prepending older items keeps the visible row anchored by its identity. Giving new IDs to existing rows discards that identity. A history view can let incoming messages follow the end while someone is reading the latest conversation, then preserve their place as soon as they scroll back. [Messenger example](/guide/messenger)

SwiftUI tracks visible identity with a scroll target layout. Compose keeps each row under its stable key and aligns jumps against the measured viewport. [SwiftUI scroll position](<https://developer.apple.com/documentation/swiftui/view/scrollposition(id:anchor:)>) · [Compose LazyListState](https://developer.android.com/reference/kotlin/androidx/compose/foundation/lazy/LazyListState)
