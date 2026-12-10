import BackgroundTasks
import Foundation

enum MvBackground {
    static func schedule(_ identifier: String, minutes: Double) {
        let request = BGAppRefreshTaskRequest(identifier: identifier)
        request.earliestBeginDate = Date(timeIntervalSinceNow: minutes * 60)
        do {
            try BGTaskScheduler.shared.submit(request)
        } catch {
            print("The background refresh is not scheduled: \(error.localizedDescription)")
        }
    }
}
