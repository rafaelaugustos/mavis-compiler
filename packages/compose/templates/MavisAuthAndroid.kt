package mavis.generated

import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

/** The sign in that waits for the link its page sends back to the app. */
object MvAuth {
    private var waiting: ((String?) -> Unit)? = null
    private var scheme: String? = null

    /** Whether an intent is the link that a sign in waits for, which it is then given. */
    fun received(intent: Intent?): Boolean {
        val data = intent?.data ?: return false
        val given = waiting ?: return false
        if (!data.scheme.equals(scheme, ignoreCase = true)) return false
        waiting = null
        given(data.toString())
        return true
    }

    internal suspend fun open(url: String, callbackScheme: String): String? {
        val activity = MvPermissions.activity ?: return null
        return suspendCancellableCoroutine { continuation ->
            var left = false
            lateinit var observer: LifecycleEventObserver
            lateinit var finish: (String?) -> Unit
            finish = { result ->
                activity.lifecycle.removeObserver(observer)
                if (waiting === finish) waiting = null
                if (continuation.isActive) continuation.resume(result)
            }
            observer = LifecycleEventObserver { _, event ->
                if (event == Lifecycle.Event.ON_STOP) left = true
                if (event == Lifecycle.Event.ON_RESUME && left)
                    activity.window.decorView.post { if (waiting === finish) finish(null) }
            }
            waiting?.invoke(null)
            waiting = finish
            scheme = callbackScheme
            activity.lifecycle.addObserver(observer)
            continuation.invokeOnCancellation { activity.runOnUiThread { if (waiting === finish) finish(null) } }
            try {
                CustomTabsIntent.Builder().build().launchUrl(activity, Uri.parse(url))
            } catch (_: Exception) {
                finish(null)
            }
        }
    }
}

/** Opens a page of a sign in, and gives the link it sends back to the scheme, or null. */
suspend fun authenticate(url: String, callbackScheme: String): String? = MvAuth.open(url, callbackScheme)
