# Glass surfaces

`Glass` is a layout with a shaped surface. It uses the same `rows`, `columns` and child placement as `Grid`. Set `variant` to `regular` or `clear`, `radius` to a length or `capsule`, and `tint` to a supported color. `GlassGroup spacing="16"` describes how close neighbouring glass surfaces may join on systems that support it.

```vue
<Glass radius="26" vertical-alignment="bottom" class="composer">
  <Column>
    <Input v-model="title" placeholder="What was it for?" />
    <Button @click="save">Save</Button>
  </Column>
</Glass>
```

SwiftUI uses Liquid Glass on iOS/macOS 26 or later and a material on earlier supported systems. Compose uses a clipped translucent background with the requested shape and tint. Interactive glass and group blending are Apple-specific visual effects. Inputs and buttons inside the surface stay interactive on both backends.
