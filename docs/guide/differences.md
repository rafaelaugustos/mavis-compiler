---
title: 'Differences from NativeScript'
description: 'Where the SwiftUI that Typewing writes does not do what the NativeScript app does.'
---

# Differences from NativeScript

Typewing refuses what it cannot translate faithfully. What it does translate still differs from the NativeScript app in these ways, each of them a choice that is written down.

- **Controls.** A `Button`, a `Switch` and a `TextField` are SwiftUI's, with their own size and look. A button's text that does not fit goes on to another line, where NativeScript cuts it in the middle.
- **Left and right.** `left` and `right` are the leading and the trailing edge, which swap in a language written from right to left.
- **Bar items.** UIKit names its own bar items in the language of the device. Typewing writes each name as a key, `Text("Done")`, which the app translates in its string catalog.
- **An empty bar.** NativeScript hides the bar of a first page that has no title and no item. Typewing decides that from the template, so a title that is bound and happens to be empty still has its bar, and so does a bar whose only items are under a condition that does not hold.
- **Scrolled content.** NativeScript makes what a `ScrollView` holds at least as tall as the view, so a background on it reaches the bottom. In SwiftUI it is as tall as it needs: put the background on the `ScrollView` or on the `Page`.
- **Glass.** Liquid Glass is drawn by the system, and looks as it does on the system the app runs on. Before iOS 26 a `GlassView` has the blur of a regular material, which is Jolt's `glassFallback="blur"`.
- **Scoped styles.** Vue also applies the scoped rules of a component to the root of a component it shows. Typewing keeps a component's rules to its own elements.
- **Integers.** A Swift `Int` traps on overflow where a JavaScript number loses precision. A `v-for` over a negative number is an error in both, and in Swift that error stops the app.
- **Strings.** `===`, `includes`, `startsWith` and `endsWith` compare the UTF-16 code units of two strings. Swift's `==`, `contains`, `hasPrefix` and `hasSuffix` also take two spellings of the same character, such as `é` written as one code point or as two, for equal.
- **Numbers in a string.** `Number()` reads a number written in decimal. `'0x1F'`, `'0b11'` and `'0o17'`, which JavaScript reads as 31, 3 and 15, are NaN.
- **Hidden views.** An element whose `v-show` is false leaves the view and comes back as a new one, so what the control itself was keeping, such as which field has the focus, starts again.
- **Arrays that are watched.** A watcher on an array runs when what the array holds changes. Vue also runs it when the array is replaced by an equal one.
- **Searching numbers.** `includes` finds `NaN` and no comparison in Swift does, so it is refused on numbers that may have a fraction. `indexOf` never finds it in either.
- **Versions.** `@Observable` and `onChange` in the form Typewing writes need iOS 17 or macOS 14. What is written for one does not build for the other, since a bar has other places on a Mac: `--platform` says which it is for.
- **On a Mac.** The app is the one NativeScript shows on an iPhone, in a window that can be any size. Its bar is the toolbar of the window, with one size of title, and a button in it is drawn as the Mac draws its own.
