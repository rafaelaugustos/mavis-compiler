package mavis.generated

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.util.concurrent.TimeUnit

private const val CHANNEL = "mavis-notifications"

/**
 * Shows a notification `seconds` from now, after asking the person to allow notifications. One
 * scheduled with the same id is replaced, and opening it opens `link` in the app.
 */
suspend fun scheduleNotification(id: String, title: String, body: String, seconds: Double, link: String = ""): Boolean {
    val context = MvPermissions.activity ?: MvPermissions.context ?: return false
    if (Build.VERSION.SDK_INT >= 33 && !mvAsk(arrayOf("android.permission.POST_NOTIFICATIONS")) { given -> given.all { it } }) return false
    val request = OneTimeWorkRequestBuilder<MvNotificationWorker>()
        .setInitialDelay((seconds * 1000).toLong().coerceAtLeast(0), TimeUnit.MILLISECONDS)
        .setInputData(workDataOf("id" to id, "title" to title, "body" to body, "link" to link))
        .build()
    WorkManager.getInstance(context).enqueueUniqueWork("mavis-notification-$id", ExistingWorkPolicy.REPLACE, request)
    return true
}

/** Takes back the notification scheduled with this id, if it has not shown yet. */
fun cancelNotification(id: String) {
    val context = MvPermissions.activity ?: MvPermissions.context ?: return
    WorkManager.getInstance(context).cancelUniqueWork("mavis-notification-$id")
}

/** Shows a scheduled notification when its time comes, even when the app is closed. */
class MvNotificationWorker(context: Context, parameters: WorkerParameters) : Worker(context, parameters) {
    override fun doWork(): Result {
        val id = inputData.getString("id") ?: return Result.success()
        val context = applicationContext
        val opened = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return Result.success()
        opened.action = "${context.packageName}.NOTIFICATION"
        inputData.getString("link")?.takeIf { it.isNotEmpty() }?.let { opened.putExtra("link", it) }
        val pending = PendingIntent.getActivity(context, id.hashCode(), opened, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val manager = context.getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26)
            manager.createNotificationChannel(NotificationChannel(CHANNEL, "Notifications", NotificationManager.IMPORTANCE_DEFAULT))
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, CHANNEL) else @Suppress("DEPRECATION") Notification.Builder(context)
        val notification = builder
            .setSmallIcon(context.applicationInfo.icon.takeIf { it != 0 } ?: android.R.drawable.sym_def_app_icon)
            .setContentTitle(inputData.getString("title"))
            .setContentText(inputData.getString("body"))
            .setContentIntent(pending)
            .setAutoCancel(true)
            .build()
        manager.notify(id.hashCode(), notification)
        return Result.success()
    }
}
