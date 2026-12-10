---
title: 'Previews and reloads'
description: 'Each view of an app comes with a preview for Xcode and Android Studio, and --watch --run opens the app again as it was after each change.'
---

# Previews and reloads

## Previews

Each view of an app comes with a preview: a `PreviewProvider` for Xcode's canvas, in debug builds only, and a `@Preview` composable for Android Studio. A prop with no default value is given a sample of its type: its name as text, as `"Due label"` for `dueLabel`, one for a number, false, now for a date, a list of one sample element, and an object with a sample of each field. A value that may be missing is missing.

```swift
#if DEBUG
struct TaskRow_Previews: PreviewProvider {
    static var previews: some View {
        TaskRow(task: Task(id: 1, title: "Title", isDone: false), dueLabel: "Due label")
    }
}
#endif
```

```kotlin
@Preview(showBackground = true)
@Composable
private fun TaskRowPreview() {
    TaskRow(task = Task(id = 1L, title = "Title", isDone = false), dueLabel = "Due label")
}
```

A view that shows what its parent puts in a slot has no preview of its own, and is seen in its parent's. Android Studio draws previews with `ui-tooling`, which the app has in its debug builds only, and a release build leaves the previews out. A Compose Desktop app has none, and neither do views built alone, without `--app`.

## Reloads that keep state

`build --watch --run` builds the app again on each change and opens it again as it was: the state of the component it opens on and of its stores is kept from one launch to the next, as stored state is. A path of screens is state too, so the app opens again on the screen it was on.

The state starts from its initial values at the start of each `--watch --run`, and when `r` is pressed in its terminal. A state whose initial value the source changes starts again from the new one, and so does [stored state](/guide/storage): when the posts that `stored('posts', [...])` begins with are changed, the app shows them, and not what it stored before. What did not change keeps its value. The state of the other components, such as a screen that was pushed, starts again from its initial values, as it does when the screen is shown again.

The kept state is written with the app's other stored state, under keys of its own that start with `__mvDev`, and only by `--watch --run`: a build without it, and a release, keep nothing. A build without it, and a release, also read stored state under its own key, whatever its initial value, as an app updated from a store must.
