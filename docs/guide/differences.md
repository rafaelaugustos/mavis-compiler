# Platform behaviour

The same component and event model runs on both native backends. The host determines how typography, inputs, toolbars and surfaces appear:

- SwiftUI uses Apple controls and system symbols. On macOS, actions appear in the window toolbar. Compose uses Foundation controls, portable vectors and an in-content toolbar.
- Text uses native fonts and metrics. Lines can wrap at different widths.
- SwiftUI uses native glass and material where available. Compose draws a translucent shaped fallback.
- `Scroll` contains one child, normally a `Column` or `Row`. Lists are laid out eagerly. Assign a known extent along the scrolling axis.
- The source uses `import { ref, computed } from 'vue'` and Typewing components. Projects from the NativeScript-Vue prototype need their templates migrated. For example, use `Column` for `StackLayout`, `Text` for `Label`, `Input` for `TextField`, `Toolbar` for `ActionBar` and `@click` for `@tap`. Ordinary browser HTML elements require their own mapping and are outside this vocabulary.
