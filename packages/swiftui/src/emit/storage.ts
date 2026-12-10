import { escaped } from '../swift.js'

/**
 * Saved values, one file each. A value is encoded when it changes rather than on every update of
 * a view, and written in order on a queue of its own, each write taking the latest value of its
 * key. A value still waiting to be written is what a read finds, and the app waits for the
 * queue as it ends. A secure value is kept in the Keychain, with an empty file beside the others
 * to tell it from one an earlier install left there, since the Keychain outlives the app.
 */
export function storageSource(identifier?: string): string {
  return `import Foundation
import CryptoKit
import Observation
import Security
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

enum MavisStorage {
    private static let lock = NSLock()
    private static let writer = DispatchQueue(label: "MavisStorage", qos: .utility)
    private static var saved: [String: Data] = [:]
    private static var pending: [String: Data] = [:]
    private static var generations: [String: Int] = [:]
    private static var secrets: Set<String> = []
    private static let finishing: Void = {
        #if canImport(UIKit)
        let ending = UIApplication.willTerminateNotification
        #elseif canImport(AppKit)
        let ending = NSApplication.willTerminateNotification
        #endif
        NotificationCenter.default.addObserver(forName: ending, object: nil, queue: nil) { _ in finish() }
    }()

    /// Waits until everything saved so far is written.
    static func finish() { writer.sync {} }

    private static let app = ${identifier ? `"${escaped(identifier)}"` : 'Bundle.main.bundleIdentifier ?? ProcessInfo.processInfo.processName'}

    private static func file(_ key: String, kind: String = "json") throws -> URL {
        let base = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                               appropriateFor: nil, create: true)
        let folder = base.appendingPathComponent(app, isDirectory: true).appendingPathComponent("Mavis", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let name = SHA256.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
        return folder.appendingPathComponent(name + "." + kind)
    }

    private static func secret(_ key: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: app + ".mavis",
         kSecAttrAccount as String: key]
    }

    private static func readSecret(_ key: String) -> Data? {
        guard let marker = try? file(key, kind: "secret"), FileManager.default.fileExists(atPath: marker.path) else { return nil }
        var query = secret(key)
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var found: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess else { return nil }
        return found as? Data
    }

    private static func writeSecret(_ data: Data, key: String) throws {
        let query = secret(key)
        var status = SecItemUpdate(query as CFDictionary, [kSecValueData as String: data] as CFDictionary)
        if status == errSecItemNotFound {
            var item = query
            item[kSecValueData as String] = data
            item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            status = SecItemAdd(item as CFDictionary, nil)
        }
        guard status == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(status)) }
        try Data().write(to: file(key, kind: "secret"), options: .atomic)
    }

    static func read<T: Codable>(_ key: String, secure: Bool = false, default initial: @autoclosure () -> T) -> T {
        _ = finishing
        let decoder = JSONDecoder()
        decoder.nonConformingFloatDecodingStrategy = .convertFromString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
        if secure { lock.withLock { _ = secrets.insert(key) } }
        let stored = lock.withLock { pending[key] } ?? (secure ? readSecret(key) : try? Data(contentsOf: file(key)))
        let value = stored.flatMap { try? decoder.decode(T.self, from: $0) } ?? initial()
        if let data = encoded(value) { lock.withLock { saved[key] = data } }
        return value
    }

    private static func encoded<T: Encodable>(_ value: T) -> Data? {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        encoder.nonConformingFloatEncodingStrategy = .convertToString(positiveInfinity: "Infinity", negativeInfinity: "-Infinity", nan: "NaN")
        return try? encoder.encode(value)
    }

    /// Saves a value that holds no objects, whenever a view sees it change.
    static func save<T: Encodable>(_ value: T, key: String) {
        if let data = encoded(value) { store(data, key: key) }
    }

    /// Saves a value that holds objects now and whenever a field of one of them changes.
    @MainActor static func track<T: Encodable>(_ key: String, _ value: @escaping () -> T) {
        let generation = lock.withLock { () -> Int in
            generations[key, default: 0] += 1
            return generations[key]!
        }
        let data = withObservationTracking({ encoded(value()) }, onChange: {
            DispatchQueue.main.async {
                if lock.withLock({ generations[key] }) == generation { track(key, value) }
            }
        })
        if let data { store(data, key: key) }
    }

    private static func store(_ data: Data, key: String) {
        let isFirst = lock.withLock { () -> Bool? in
            if saved[key] == data { return nil }
            saved[key] = data
            return pending.updateValue(data, forKey: key) == nil
        }
        if isFirst == true { writer.async { flush(key) } }
    }

    private static func flush(_ key: String) {
        let isSecret = lock.withLock { secrets.contains(key) }
        while let data = lock.withLock({ pending[key] }) {
            do {
                if isSecret { try writeSecret(data, key: key) }
                else { try data.write(to: file(key), options: .atomic) }
            }
            catch { NSLog("Mavis Compiler could not persist %@: %@", key, error.localizedDescription) }
            let isDone = lock.withLock { () -> Bool in
                guard pending[key] == data else { return false }
                pending[key] = nil
                return true
            }
            if isDone { return }
        }
    }
}
`
}
