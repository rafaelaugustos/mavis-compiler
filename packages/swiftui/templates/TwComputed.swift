import Foundation
import Observation

/// The last value of a computed property, kept until what it was computed from changes, as a
/// Vue `computed` keeps it. The values it reads directly are its keys. The fields of objects it
/// reads are observed, and a change to one of them makes the view that showed it draw again.
@Observable
final class TwComputed<Value>: @unchecked Sendable {
    @ObservationIgnored private var keys: [AnyHashable]?
    @ObservationIgnored private var cached: Value?
    @ObservationIgnored private var generation = 0
    private var changes = 0

    func value(of next: [AnyHashable], observing: Bool = false, _ calculate: () -> Value) -> Value {
        _ = changes
        if keys == next, let cached { return cached }
        generation &+= 1
        let current = generation
        let value = observing
            ? withObservationTracking(calculate, onChange: { [weak self] in self?.changed(current) })
            : calculate()
        keys = next
        cached = value
        return value
    }

    private func changed(_ seen: Int) {
        let forget = { [self] in
            guard generation == seen, keys != nil else { return }
            keys = nil
            changes &+= 1
        }
        if Thread.isMainThread { forget() } else { DispatchQueue.main.async(execute: forget) }
    }
}

/// A key that tells whether a value is the same one, as JavaScript's `Object.is` does: the same
/// storage of the same elements, the same object, or the same number, where NaN is the same as
/// NaN and -0 is not 0. A key keeps what it stands for, so nothing changes it in place meanwhile.
struct TwSame: Hashable {
    private let held: Any
    private let identity: UnsafeRawPointer?
    private let count: Int

    init<Element>(_ array: [Element]) {
        held = array
        identity = array.withUnsafeBufferPointer { UnsafeRawPointer($0.baseAddress) }
        count = array.count
    }

    init(_ number: Double) {
        held = number
        identity = nil
        count = Int(truncatingIfNeeded: (number.isNaN ? Double.nan : number).bitPattern)
    }

    init(_ object: AnyObject) {
        held = object
        identity = UnsafeRawPointer(Unmanaged.passUnretained(object).toOpaque())
        count = -1
    }

    static func == (a: TwSame, b: TwSame) -> Bool { a.identity == b.identity && a.count == b.count }

    func hash(into hasher: inout Hasher) {
        hasher.combine(identity)
        hasher.combine(count)
    }
}
