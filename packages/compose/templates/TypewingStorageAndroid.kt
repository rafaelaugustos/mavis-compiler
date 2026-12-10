package typewing.generated

import android.util.AtomicFile
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import java.io.File

@Composable
internal fun twStore(): TwStore {
    val context = LocalContext.current.applicationContext
    return remember(context) { TwStore.at(File(context.filesDir, "typewing")) }
}

internal fun twReadEntry(file: File) = AtomicFile(file).openRead().bufferedReader(Charsets.UTF_8).use { it.readText() }

internal fun twWriteEntry(file: File, json: String) {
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
