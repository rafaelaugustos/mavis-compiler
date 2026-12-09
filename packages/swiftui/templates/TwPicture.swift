import SwiftUI
import ImageIO

struct TwPicture: View {
    enum Source: Hashable { case asset(String), uri(String) }
    let source: Source
    let alt: String
    let fill: Bool
    @State private var loaded: (Source, CGImage)?

    var body: some View {
        Group {
            if let (key, bitmap) = loaded, key == source {
                SwiftUI.Image(decorative: bitmap, scale: 1)
                    .resizable().aspectRatio(contentMode: fill ? .fill : .fit)
            } else { Color.clear }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: alt))
        .accessibilityAddTraits(.isImage)
        .accessibilityHidden(alt.isEmpty)
        .task(id: source) {
            loaded = nil
            guard let image = await Self.load(source), !Task.isCancelled else { return }
            loaded = (source, image)
        }
    }

    private static func load(_ source: Source) async -> CGImage? {
        let url: URL?
        switch source {
        case .asset(let name):
            guard !name.isEmpty else { return nil }
            let bundle = /* asset bundle */
            url = bundle.url(forResource: name, withExtension: nil)
                ?? bundle.url(forResource: name, withExtension: nil, subdirectory: "Resources")
        case .uri(let value):
            url = URL(string: value)
        }
        guard let url else { return nil }
        do {
            let bytes: Data
            switch url.scheme?.lowercased() {
            case "https", "http":
                let (data, response) = try await URLSession.shared.data(from: url)
                guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else { return nil }
                bytes = data
            case "file", "data":
                bytes = try Data(contentsOf: url)
            default: return nil
            }
            try Task.checkCancellation()
            guard let source = CGImageSourceCreateWithData(bytes as CFData, nil) else { return nil }
            let options: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                            kCGImageSourceCreateThumbnailWithTransform: true,
                                            kCGImageSourceThumbnailMaxPixelSize: 4096]
            return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
        } catch { return nil }
    }
}
