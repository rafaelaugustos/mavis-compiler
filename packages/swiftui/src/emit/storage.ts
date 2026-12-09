import { escaped } from '../swift.js'

export function storageSource(identifier?: string): string {
  return `import Foundation
import CryptoKit

enum TypewingStorage {
    struct Field: CodingKey {
        let stringValue: String
        var intValue: Int? { nil }
        init(_ name: String) { stringValue = name }
        init?(stringValue: String) { self.init(stringValue) }
        init?(intValue: Int) { return nil }
    }

    private static func file(_ key: String) throws -> URL {
        let base = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                               appropriateFor: nil, create: true)
        let app = ${identifier ? `"${escaped(identifier)}"` : 'Bundle.main.bundleIdentifier ?? ProcessInfo.processInfo.processName'}
        let folder = base.appendingPathComponent(app, isDirectory: true).appendingPathComponent("Typewing", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let name = SHA256.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
        return folder.appendingPathComponent(name + ".json")
    }

    static func read<T: Decodable>(_ key: String, default initial: @autoclosure () -> T) -> T {
        do {
            let decoder = JSONDecoder()
            decoder.nonConformingFloatDecodingStrategy = .convertFromString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
            return try decoder.decode(T.self, from: Data(contentsOf: file(key)))
        } catch { return initial() }
    }

    static func snapshot<T: Encodable>(_ value: T) -> Data? {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        encoder.nonConformingFloatEncodingStrategy = .convertToString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
        return try? encoder.encode(value)
    }

    static func write(_ data: Data?, key: String) {
        guard let data else { return }
        do { try data.write(to: file(key), options: .atomic) }
        catch { NSLog("Typewing could not persist %@: %@", key, error.localizedDescription) }
    }
}
`
}
