# Tabs and tab navigation

Use `Tabs` at the root of a component for top-level destinations. Give every `Tab` a unique literal `id`, a string `title` and optionally a Mavis Compiler `icon` such as `bookmark` or `edit`. Each tab holds one `Screen`, one `Navigation` or a component rooted in either. Declaration order sets the order in the tab bar.

::: code-group

```vue [Vue]
<Tabs v-model="section">
  <Tab id="books" title="Books" icon="bookmark"><Books /></Tab>
  <Tab id="journal" title="Journal" icon="edit"><Journal /></Tab>
</Tabs>
```

```tsx [React]
<Tabs value={section} onChange={setSection}>
  <Tab id="books" title="Books" icon="bookmark">
    <Books />
  </Tab>
  <Tab id="journal" title="Journal" icon="edit">
    <Journal />
  </Tab>
</Tabs>
```

```dart [Dart]
Tabs(value: section, onChange: (id) => section = id, children: [
  Tab(id: 'books', title: 'Books', icon: 'bookmark', children: [Books()]),
  Tab(id: 'journal', title: 'Journal', icon: 'edit', children: [Journal()]),
])
```

:::

Initialize `section` to one of the IDs, for example `'books'`. Changing it in an event selects that tab. Omit the binding to start on the first tab and let the control own its selection.

### Independent navigation

Give each tab its own `Navigation` path. Opening a book can push onto `bookPath`, while opening the journal editor pushes onto `journalPath`. Switching back to Books restores its current screen; Back pops the active path. A root list keeps its scroll position when a reader switches tabs or returns from a detail. SwiftUI uses `TabView` and a `NavigationStack` per tab. Android shows a Material navigation bar and desktop Compose shows a tab row.

The Library example lets you open a book, switch to Journal, write a note, and return to the same book. [Vue, React and Dart example](/guide/library) · [Navigation paths and destination screens](/guide/screens)
