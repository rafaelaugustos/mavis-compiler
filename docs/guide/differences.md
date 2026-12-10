# Platform behaviour

The same component and event model runs on both native backends. The host determines how typography, inputs, toolbars and surfaces appear:

- SwiftUI uses Apple controls and system symbols. On macOS, actions appear in the window toolbar. Compose uses Foundation controls, portable vectors and an in-content toolbar.
- Text uses native fonts and metrics. Lines can wrap at different widths.
- SwiftUI uses native glass and material where available. Compose draws a translucent shaped fallback.
- `Scroll` contains one child, normally a `Column` or `Row`, and needs a known extent along its scrolling axis. A repetition inside that `Column` or `Row` creates every row up front: a `ForEach` in a `VStack`, or a `Column` in a `verticalScroll` box. A [`List`](/guide/list-position) creates only the rows near its viewport: a SwiftUI `List` or `LazyVStack`, and a Compose `LazyColumn`.
- Decoded images are kept in a memory cache for the whole app. Apple targets use `NSCache`, which the system empties when memory runs short. Compose bounds its cache to an eighth of the heap and drops the least recently used images first. [Images](/guide/images#decoding-and-caching)
