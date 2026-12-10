import Observation
import SwiftUI

/// The width of the window the app shows, kept by the view at its root.
@MainActor
@Observable
final class MvWindow {
    static let shared = MvWindow()
    var width: Double = 0
}

/// The width of the window, in points: a view that reads it shows again as it changes.
@MainActor
func windowWidth() -> Double {
    MvWindow.shared.width
}

/// Measures the root of the app as the window changes, as a turned iPad or a split screen.
struct MvMeasured: ViewModifier {
    func body(content: Content) -> some View {
        content.onGeometryChange(for: Double.self) { proxy in
            Double(proxy.size.width)
        } action: { width in
            MvWindow.shared.width = width
        }
    }
}
