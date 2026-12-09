# Platform behaviour

The same component and event model runs on both native backends. The host determines how typography, inputs, toolbars and surfaces appear:

- SwiftUI uses Apple controls and system symbols. On macOS, actions appear in the window toolbar. Compose uses Foundation controls, portable vectors and an in-content toolbar.
- Text uses native fonts and metrics. Lines can wrap at different widths.
- SwiftUI uses native glass and material where available. Compose draws a translucent shaped fallback.
- `Scroll` contains one child, normally a `Column` or `Row`. Lists are laid out eagerly. Assign a known extent along the scrolling axis.
