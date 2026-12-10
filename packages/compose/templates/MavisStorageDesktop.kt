package mavis.generated

import androidx.compose.runtime.*
import java.io.File
import java.nio.file.AtomicMoveNotSupportedException
import java.nio.file.Files
import java.nio.file.StandardCopyOption.*

@Composable
internal fun mvStore(): MvStore = remember { mvAppStore() }

internal fun mvAppStore(): MvStore {
    val home = File(System.getProperty("user.home"))
    val os = System.getProperty("os.name")
    val base = System.getProperty("mavis.storage.dir")?.let(::File) ?: when {
        os.startsWith("Mac") -> File(home, "Library/Application Support")
        os.startsWith("Windows") -> System.getenv("LOCALAPPDATA")?.let(::File) ?: File(home, "AppData/Local")
        else -> System.getenv("XDG_DATA_HOME")?.let(::File) ?: File(home, ".local/share")
    }
    val appId = /* app id */
    return MvStore.at(File(File(base, appId), "Mavis"))
}

/** The desktop has no keystore that Compose reaches, so a secure value is a file only its user can read. */
internal fun mvSeal(text: String) = text

internal fun mvOpen(sealed: String) = sealed

internal fun mvReadEntry(file: File) = file.readText(Charsets.UTF_8)

internal fun mvWriteEntry(file: File, json: String) {
    val temp = Files.createTempFile(file.parentFile.toPath(), ".mavis-", ".tmp")
    try {
        Files.writeString(temp, json, Charsets.UTF_8)
        try { Files.move(temp, file.toPath(), ATOMIC_MOVE, REPLACE_EXISTING) }
        catch (_: AtomicMoveNotSupportedException) { Files.move(temp, file.toPath(), REPLACE_EXISTING) }
    } finally { Files.deleteIfExists(temp) }
}
