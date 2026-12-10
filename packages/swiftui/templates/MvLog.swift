import Foundation
import os

/// What `console.log` and its levels write: the unified log, by the file each call is written in,
/// which Xcode shows and `log stream` reads, and the terminal of `--run` on a simulator. The log
/// has no level for warnings, so a warning is an error whose text says it is one.
enum MvLog {
    private static func logger(_ category: String) -> Logger {
        Logger(subsystem: Bundle.main.bundleIdentifier ?? "Mavis", category: category)
    }

    static func debug(_ category: String, _ message: String) {
        logger(category).debug("\(message, privacy: .public)")
    }

    static func info(_ category: String, _ message: String) {
        logger(category).info("\(message, privacy: .public)")
    }

    static func log(_ category: String, _ message: String) {
        logger(category).notice("\(message, privacy: .public)")
    }

    static func warn(_ category: String, _ message: String) {
        logger(category).warning("warning: \(message, privacy: .public)")
    }

    static func error(_ category: String, _ message: String) {
        logger(category).error("\(message, privacy: .public)")
    }
}
