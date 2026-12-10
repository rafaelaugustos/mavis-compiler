package mavis.generated

import java.awt.FileDialog
import java.awt.Frame
import java.io.File
import java.util.UUID
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Lets the person choose an image file, and gives the file URL of a copy of it. */
suspend fun pickPhoto(): String? = withContext(Dispatchers.IO) {
    val dialog = FileDialog(null as Frame?, "Choose a photo", FileDialog.LOAD)
    dialog.setFilenameFilter { _, name ->
        name.substringAfterLast('.', "").lowercase() in setOf("jpg", "jpeg", "png", "gif", "webp", "heic", "bmp")
    }
    dialog.isVisible = true
    val name = dialog.file ?: return@withContext null
    val chosen = File(dialog.directory, name)
    val folder = File(System.getProperty("java.io.tmpdir"), "mavis-photos").apply { mkdirs() }
    val extension = chosen.extension.lowercase().ifEmpty { "jpg" }
    val copy = File(folder, "${UUID.randomUUID()}.$extension")
    chosen.copyTo(copy)
    copy.toURI().toString()
}

/** A computer takes no photos. */
@Suppress("UNUSED_PARAMETER", "RedundantSuspendModifier")
suspend fun takePhoto(reason: String): String? = null
