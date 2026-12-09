# Pressable

Use `Pressable` when the entire contents should activate one action. Its label can contain images, text, a grid or a custom row. Multiple direct children stack vertically. Put a `Row` inside for horizontal content. Size and padding belong to the hit area.

::: code-group

```vue [Vue]
<Pressable :accessibility-label="contact.name" @click="open(contact.id)">
  <Row><Image :src="contact.avatar" :assets="['./mara.png', './jules.png']" /><Text>{{ contact.name }}</Text></Row>
</Pressable>
```

```tsx [React]
<Pressable accessibilityLabel={contact.name} onClick={() => open(contact.id)}>
  <Row>
    <Image src={contact.avatar} assets={['./mara.png', './jules.png']} />
    <Text>{contact.name}</Text>
  </Row>
</Pressable>
```

```dart [Dart]
Pressable(accessibilityLabel: contact.name, onClick: () => open(contact.id),
  children: [Row(children: [
    Image(src: contact.avatar, assets: ['./mara.png', './jules.png']),
    Text(contact.name),
  ])])
```

:::

Supply a meaningful `accessibilityLabel`. The native accessibility tree exposes the contents as a button with that name. Tapping the content, activating the focused button with the keyboard or using its accessibility action invokes `click`. SwiftUI dims the label during a press and Compose uses its native clickable indication. `disabled` suppresses activation and exposes the disabled state. Place secondary actions in separate sibling controls so each has its own focus target. [Messenger example](/guide/messenger)
