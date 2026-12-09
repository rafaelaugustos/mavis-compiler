---
title: 'Liquid Glass'
description: "Jolt's GlassView and GlassContainer become Liquid Glass from iOS 26, and a blurred material before it."
---

# Liquid Glass

`GlassView` and `GlassContainer` are the elements of [Jolt](https://github.com/rafaelaugustos/jolt) for Apple's Liquid Glass. Typewing reads them as Jolt declares them and writes the glass of SwiftUI, with what an older system has in its place.

```vue
<GlassContainer columns="*, auto" verticalAlignment="bottom" class="composer">
  <GlassView col="0" class="field">
    <TextField v-model="draft" hint="What happened?" />
  </GlassView>
  <GlassView col="1" glassTint="#007aff" glassInteractive="true" class="send">
    <Button text="Add" class="add" @tap="add" />
  </GlassView>
</GlassContainer>
```

```swift
GlassGroup(spacing: 16) {
    HStack(spacing: 0) {
        ZStack {
            TextField(text: $draft) {
                Text(verbatim: "What happened?")
            }
            .frame(maxHeight: .infinity)
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .glass()
        ZStack {
            Button {
                add()
            } label: {
                Text(verbatim: "Add")
                    .fontWeight(.semibold)
                    .foregroundStyle(.white)
                    .frame(maxHeight: .infinity)
            }
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .frame(maxHeight: .infinity)
        .glass(tint: Color(red: 0, green: 122 / 255, blue: 1), isInteractive: true)
        .padding(.leading, 8)
    }
    .fixedSize(horizontal: false, vertical: true)
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(EdgeInsets(top: 0, leading: 16, bottom: 12, trailing: 16))
    .frame(maxHeight: .infinity, alignment: .bottom)
}
```

## What becomes what

| NativeScript                         | SwiftUI                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------ |
| `<GlassView>`                        | `.glass()`: `.glassEffect()` from iOS 26, a blurred material before that |
| `<GlassContainer glassSpacing="16">` | `GlassGroup(spacing: 16) { … }`: a `GlassEffectContainer` from iOS 26    |

A `GlassView` is a `GridLayout` with glass for a background, and takes Jolt's attributes: `glassStyle` (`regular` or `clear`), `glassRadius` (`capsule` or a number of points), `glassTint` and `glassInteractive`. A file that uses glass ends with the two helpers that choose between Liquid Glass and what iOS 17 has, so the same view runs on both.

## Before iOS 26

The app is written for iOS 17, and glass came with iOS 26. A file that uses glass ends with the helpers that choose between them where the app runs:

```swift
private extension View {
    /// Liquid Glass where the system has it, and the blur it had before where it does not.
    @ViewBuilder
    func glass(
        cornerRadius: CGFloat? = nil,
        tint: Color? = nil,
        isClear: Bool = false,
        isInteractive: Bool = false
    ) -> some View {
        let shape = cornerRadius.map { AnyShape(.rect(cornerRadius: $0)) } ?? AnyShape(.capsule)
        if #available(iOS 26.0, macOS 26.0, *) {
            glassEffect((isClear ? Glass.clear : .regular).tint(tint).interactive(isInteractive), in: shape)
        } else {
            background(.regularMaterial, in: shape)
        }
    }
}

/// Glass that joins other glass near it, where the system has Liquid Glass.
private struct GlassGroup<Content: View>: View {
    let spacing: CGFloat
    @ViewBuilder let content: Content

    var body: some View {
        if #available(iOS 26.0, macOS 26.0, *) {
            GlassEffectContainer(spacing: spacing) { content }
        } else {
            content
        }
    }
}
```

Liquid Glass is drawn by the system, and looks as it does on the system the app runs on. The material before iOS 26 is Jolt's `glassFallback="blur"`, and the only fallback Typewing takes.

## Refused

`backgroundColor` or `borderRadius` on a `GlassView`, whose background is the glass and whose corners are `glassRadius`; a `glassFallback` other than `blur`; and a `glassSpacing` outside 0 to 200.
