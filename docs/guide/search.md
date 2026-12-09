# Search in a Screen

Place a single `Search` directly inside `Screen` alongside its content and optional `Toolbar`. Bind the query to a string and supply an optional `placeholder`. Typing and clearing update that string. Your component chooses which records match, so a query can search titles, names or another field.

::: code-group

```vue [Vue]
<Screen>
  <Search v-model="query" placeholder="Search books" />
  <List><Text v-for="book in results" :key="book" :text="book" /></List>
</Screen>
```

```tsx [React]
<Screen>
  <Search value={query} onChange={setQuery} placeholder="Search books" />
  <List>
    {results.map((book) => (
      <Text key={book}>{book}</Text>
    ))}
  </List>
</Screen>
```

```dart [Dart]
Screen(children: [
  Search(value: query, onChange: (text) => query = text, placeholder: 'Search books'),
  ListView(children: [for (final book in results) Text(book, key: book)]),
])
```

:::

For a case-insensitive match, the Vue example derives `results` with `computed(() => books.value.filter(book => book.toLowerCase().includes(query.value.trim().toLowerCase())))`. SwiftUI attaches `searchable` to the screen, allowing the host to place its search field. Compose renders a Material search input above the content. [Complete implementation in each language](/guide/library)

[HTTP and typed JSON](/guide/http) · [Forms, keyboard actions and validation](/guide/forms)
