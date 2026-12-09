---
title: 'Screens and bars'
description: 'A Page and its ActionBar become a navigation bar with its title and its buttons.'
---

# Screens and bars

A `Page` is a screen, and the `Frame` around it is the navigation it is in. Its `ActionBar` gives the screen its title and the buttons of its bar, and what the page holds has the whole screen for room.

```vue
<template>
  <Frame>
    <Page>
      <ActionBar title="Journal">
        <ActionItem ios.systemIcon="24" ios.position="left" @tap="isOpen = false" />
        <ActionItem icon="sys://square.and.pencil" ios.position="right" text="Write" @tap="write" />
      </ActionBar>
      <GridLayout>
        <ScrollView>
          <StackLayout class="list">
            <Label v-for="entry in entries" :key="entry" :text="entry" />
          </StackLayout>
        </ScrollView>
        <GlassView verticalAlignment="bottom" horizontalAlignment="center" class="pill">
          <Button text="New entry" @tap="write" />
        </GlassView>
      </GridLayout>
    </Page>
  </Frame>
</template>

<style scoped>
.list {
  padding: 16;
}
.pill {
  padding: 12 20;
  margin-bottom: 12;
}
</style>
```

```swift
NavigationStack {
    ZStack {
        ScrollView {
            VStack(spacing: 0) {
                ForEach(entries, id: \.self) { entry in
                    Text(verbatim: entry)
                        .lineLimit(1)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity)
        }
        ZStack {
            Button {
                write()
            } label: {
                Text(verbatim: "New entry")
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .glass()
        .padding(.bottom, 12)
        .frame(maxHeight: .infinity, alignment: .bottom)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .navigationTitle(Text(verbatim: "Journal"))
    .toolbarTitleDisplayMode(.inline)
    .toolbar {
        ToolbarItem(placement: .topBarLeading) {
            Button {
                isOpen = false
            } label: {
                Label {
                    Text("Close")
                } icon: {
                    Image(systemName: "xmark")
                }
            }
        }
        ToolbarItem(placement: .topBarTrailing) {
            Button {
                write()
            } label: {
                Label {
                    Text(verbatim: "Write")
                } icon: {
                    Image(systemName: "square.and.pencil")
                }
            }
        }
    }
}
```

The button at the bottom is on a `GlassView`, which [Liquid Glass](/guide/glass) covers.

## What becomes what

| NativeScript                                               | SwiftUI                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| `<Frame>` around a `Page`                                  | `NavigationStack { … }`                                                  |
| `<Page>` that is the root of its component                 | the view alone, for whatever shows it to put in a `NavigationStack`      |
| `<ActionBar title="…">`                                    | `.navigationTitle()`, with `.toolbarTitleDisplayMode(.inline)`           |
| `iosLargeTitle="true"`                                     | `.toolbarTitleDisplayMode(.large)`                                       |
| `<ActionItem text="Edit" @tap="…">`                        | a `Button` in a `ToolbarItem`, at the left unless `ios.position="right"` |
| `ios.systemIcon="24"`, one of UIKit's bar items            | the symbol or the word UIKit shows for it: `xmark`, `plus`, `Done`       |
| `icon="sys://square.and.pencil"`                           | `Image(systemName:)`, in a `Label` with its `text` for what it is called |
| `v-if`, `v-else-if` and `v-else` on an `ActionItem`        | `if … { ToolbarItem … } else { … }` in the toolbar                       |
| `actionBarHidden="true"`, or a bar with nothing in it      | `.toolbar(.hidden, for: .navigationBar)`                                 |
| `<ScrollView>`, with `orientation="horizontal"` or without | `ScrollView { … }`, `ScrollView(.horizontal) { … }`                      |
| `<GridLayout>` with no rows and no columns                 | `ZStack { … }`, each child where its alignment puts it                   |
| `<Image src="sys://star.fill">`                            | `Image(systemName:)`, resized to fit, in the tint of the app or its own  |

## Items that come and go

The buttons of a bar change with what the screen is doing: a close button is there only while there is something to close. An `ActionItem` takes `v-if`, `v-else-if` and `v-else`, and they become an `if` in the toolbar. This is the bar of [the example app](/guide/example):

```vue
<ActionBar title="Expenses" iosLargeTitle="true">
  <ActionItem v-if="isAdding" ios.systemIcon="24" ios.position="left" @tap="close" />
  <ActionItem v-if="isAdding" text="Save" ios.position="right" @tap="save" />
  <ActionItem v-else ios.systemIcon="4" ios.position="right" @tap="isAdding = true" />
</ActionBar>
```

```swift
.navigationTitle(Text(verbatim: "Expenses"))
.toolbarTitleDisplayMode(.large)
.toolbar {
    if isAdding {
        ToolbarItem(placement: .topBarLeading) {
            Button {
                close()
            } label: {
                Label {
                    Text("Close")
                } icon: {
                    Image(systemName: "xmark")
                }
            }
        }
    }
    if isAdding {
        ToolbarItem(placement: .topBarTrailing) {
            Button {
                save()
            } label: {
                Text(verbatim: "Save")
            }
        }
    } else {
        ToolbarItem(placement: .topBarTrailing) {
            Button {
                isAdding = true
            } label: {
                Label {
                    Text("Add")
                } icon: {
                    Image(systemName: "plus")
                }
            }
        }
    }
}
```

A standard item is written with the symbol UIKit shows for it and its name as a key, `Text("Close")`, for the app to say in each of its languages.

## Scrolling and images

A `ScrollView` needs a size of its own along the way it scrolls, since what it holds has none to give it: it takes it from a `Page`, from a `*` row or from a `height`. An `Image` is a symbol of the system and has a width and a height.

## Refused

Refused, each at its line: a `Page` or a `Frame` that is not the root of its component, a component with a `Page` shown inside another (going from one screen to another is next), a `NavigationButton`, a title view or a style on an `ActionBar`, an `ActionItem` under `v-for`, an `ActionItem` with an icon from a file, a `ScrollView` in a `StackLayout` with no size, and an `Image` from a file or a URL.
