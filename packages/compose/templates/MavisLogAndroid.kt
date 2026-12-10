package mavis.generated

import android.util.Log

/**
 * What `console.log` and its levels write: Logcat, under the tag Mavis, each line after the file
 * it is written in.
 */
object MvLog {
    private const val TAG = "Mavis"

    fun debug(category: String, message: String) {
        Log.d(TAG, "[$category] $message")
    }

    fun info(category: String, message: String) {
        Log.i(TAG, "[$category] $message")
    }

    fun log(category: String, message: String) {
        Log.i(TAG, "[$category] $message")
    }

    fun warn(category: String, message: String) {
        Log.w(TAG, "[$category] $message")
    }

    fun error(category: String, message: String) {
        Log.e(TAG, "[$category] $message")
    }
}
