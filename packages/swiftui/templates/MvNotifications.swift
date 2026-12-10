import Foundation
import UserNotifications

/// Shows a notification `seconds` from now, after asking the person to allow notifications. One
/// scheduled with the same id is replaced, and opening it opens `link` in the app.
@MainActor
func scheduleNotification(id: String, title: String, body: String, seconds: Double, link: String = "") async -> Bool {
    let center = UNUserNotificationCenter.current()
    guard (try? await center.requestAuthorization(options: [.alert, .badge, .sound])) == true else { return false }
    let content = UNMutableNotificationContent()
    content.title = title
    content.body = body
    content.sound = .default
    if !link.isEmpty { content.userInfo = ["link": link] }
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(seconds, 1), repeats: false)
    do {
        try await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        return true
    } catch {
        return false
    }
}

/// Takes back the notification scheduled with this id, if it has not shown yet.
@MainActor
func cancelNotification(id: String) {
    UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
}
