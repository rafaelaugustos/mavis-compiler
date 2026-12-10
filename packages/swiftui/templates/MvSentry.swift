import Foundation
import Sentry

/// Sends an error to the Sentry project of the app, with what the app did before it.
func reportError(message: String) {
    SentrySDK.capture(message: message) { scope in
        scope.setLevel(.error)
    }
}
