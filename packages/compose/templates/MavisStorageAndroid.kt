package mavis.generated

import android.util.AtomicFile
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import java.io.File

@Composable
internal fun mvStore(): MvStore {
    val context = LocalContext.current.applicationContext
    return remember(context) { MvStore.at(File(context.filesDir, "mavis")) }
}

internal fun mvReadEntry(file: File) = AtomicFile(file).openRead().bufferedReader(Charsets.UTF_8).use { it.readText() }

internal fun mvWriteEntry(file: File, json: String) {
    val atomic = AtomicFile(file)
    val stream = atomic.startWrite()
    try {
        stream.write(json.toByteArray(Charsets.UTF_8))
        atomic.finishWrite(stream)
    } catch (error: Throwable) {
        atomic.failWrite(stream)
        throw error
    }
}
