package mavis.generated

/** A desktop app schedules no notifications. */
@Suppress("RedundantSuspendModifier", "UNUSED_PARAMETER")
suspend fun scheduleNotification(id: String, title: String, body: String, seconds: Double, link: String = ""): Boolean = false

@Suppress("UNUSED_PARAMETER")
fun cancelNotification(id: String) {}
