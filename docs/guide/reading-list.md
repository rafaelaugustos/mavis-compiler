---
title: 'Reading list'
description: 'Build a persistent reading list with native rows, a picker, a sheet and a confirmation alert in Vue, React or Dart.'
---

# Reading list

The reading list opens with _Dune_. Choose **Add** to enter another title in a sheet. Mark a book as read, choose **Unread**, then close and reopen the app. Both the books and the filter are restored. **Remove** opens a confirmation alert for the selected title.

## Store a value

The root component owns two stored values. The `books` key holds a list of typed records and the `filter` key holds one string. Editing a book updates its record, and changing the picker updates the filter. [Storage API and platform behaviour](/guide/storage)

## Lay out the list

Give `List` one keyed repetition. Each row can be a layout or an app-defined component. Use a unique, stable string or number from the item, such as its ID. The example uses the title because it rejects empty and duplicate titles and keeps the title fixed. A `List` owns its vertical scrolling. Put it directly in the screen, in a `1fr` grid row, or give it an explicit height. In Dart, `ListView` is the view and `List<Book>` is the collection type.

## Select and present

- `Picker` takes a text `label`, an `options` list of distinct strings, and a bound selection. Initialize the selection to one of the available options.
- Declare `Alert` alongside the screen’s content. It accepts a title, a message and button labels. Cancel and platform dismissal close it. Confirm also calls the supplied handler.
- A `Sheet` at the same level presents one `Screen` or an imported component rooted at `Screen`. The screen can own its toolbar, fields and buttons. Closing the sheet updates its Boolean binding. Keep draft data in separate state and commit it in the Save handler.

SwiftUI generates `List`, `Picker`, `.alert` and `.sheet`. Compose generates a keyed `LazyColumn`, a radio selection dialog and a Material `AlertDialog`. The sheet uses `ModalBottomSheet` on Android and a modal `Dialog` on desktop.

The regular `mavis-compiler build` command recognizes these features in all three languages. With `--app` it includes the required Gradle dependencies. Pass a stable `--id` to keep the storage namespace when you rename a project. When integrating standalone sources, Swift uses the host bundle identifier, Android uses its private files directory, and JVM desktop accepts `-Dmavis.app.id=com.example.library`. When adding generated Kotlin source files to an existing project yourself, include `kotlinx-serialization-json` for storage and the matching Compose Material library for presentations (Material 3 on Android, `compose.material` on desktop). [Libraries for each generated file](/guide/project-layout#compose)

## Complete example

::: code-group

<<< ../../examples/reading-list/vue/ReadingList.vue [Vue]

<<< ../../examples/reading-list/react/ReadingList.tsx [React]

<<< ../../examples/reading-list/dart/reading_list.dart [Dart]

:::
