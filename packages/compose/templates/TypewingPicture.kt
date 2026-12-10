package typewing.generated

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.IntSize
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URI
import kotlinx.coroutines.*

private fun InputStream.pictureBytes(): ByteArray = use { input ->
    val output = ByteArrayOutputStream()
    val buffer = ByteArray(8192)
    while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        require(output.size() + count <= 32 * 1024 * 1024) { "Image exceeds 32 MiB" }
        output.write(buffer, 0, count)
    }
    output.toByteArray()
}

/** A decoded image, and whether it has every pixel of the original. */
internal class TwDecodedPicture(val image: ImageBitmap, val complete: Boolean) {
    val bytes: Long get() = image.width.toLong() * image.height * 4

    /** Whether it has as many pixels as a frame of this size shows of it. */
    fun covers(size: IntSize, fill: Boolean): Boolean {
        if (complete) return true
        val across = size.width.toFloat() / image.width
        val down = size.height.toFloat() / image.height
        return (if (fill) maxOf(across, down) else minOf(across, down)) <= 1f
    }
}

/** The images of the whole app, the least recently shown leaving first past an eighth of the heap. */
internal object TwPictureCache {
    private val limit = Runtime.getRuntime().maxMemory() / 8
    private var used = 0L
    private val images = LinkedHashMap<String, TwDecodedPicture>(16, 0.75f, true)

    @Synchronized operator fun get(key: String): TwDecodedPicture? = images[key]

    @Synchronized fun keep(key: String, decoded: TwDecodedPicture) {
        val kept = images[key]
        if (kept != null && (kept.complete || kept.image.width >= decoded.image.width)) return
        images.put(key, decoded)?.let { used -= it.bytes }
        used += decoded.bytes
        val oldest = images.entries.iterator()
        while (used > limit && oldest.hasNext()) {
            val entry = oldest.next()
            if (entry.key == key) continue
            used -= entry.value.bytes
            oldest.remove()
        }
    }
}

/**
 * An image from the app or a URL, decoded off the main thread at the size it is laid out at,
 * and kept for the whole app: a row that scrolls back into view shows it at once.
 */
@Composable
internal fun TwPicture(source: String, asset: Boolean, alt: String, fill: Boolean, modifier: Modifier) {
    val openLocal = twImageOpener()
    key(source, asset, openLocal) {
        val cacheKey = (if (asset) "asset:" else "uri:") + source
        var size by remember { mutableStateOf(IntSize.Zero) }
        var bitmap by remember { mutableStateOf(TwPictureCache[cacheKey]?.image) }
        LaunchedEffect(size) {
            if (size.width <= 0 || size.height <= 0) return@LaunchedEffect
            TwPictureCache[cacheKey]?.takeIf { it.covers(size, fill) }?.let {
                bitmap = it.image
                return@LaunchedEffect
            }
            val decoded = withContext(Dispatchers.IO) {
                try {
                    val stream = if (asset) source.takeIf { it.isNotEmpty() }?.let { openLocal(it, true) } else {
                        val uri = URI(source)
                        when (uri.scheme?.lowercase()) {
                            "http", "https" -> {
                                val connection = uri.toURL().openConnection() as HttpURLConnection
                                try {
                                    connection.connectTimeout = 10000
                                    connection.readTimeout = 15000
                                    return@withContext twDecodeImage(connection.inputStream.pictureBytes(), size, fill)
                                } finally { connection.disconnect() }
                            }
                            else -> openLocal(source, false)
                        }
                    }
                    stream?.let { twDecodeImage(it.pictureBytes(), size, fill) }
                } catch (cancel: CancellationException) { throw cancel }
                  catch (_: Exception) { null }
            } ?: return@LaunchedEffect
            TwPictureCache.keep(cacheKey, decoded)
            bitmap = decoded.image
        }
        val measured = modifier.onSizeChanged { size = it }
        val image = bitmap
        if (image != null) Image(image, alt.ifEmpty { null }, measured.clipToBounds(),
            contentScale = if (fill) ContentScale.Crop else ContentScale.Fit)
        else Box(measured.semantics { if (alt.isNotEmpty()) { contentDescription = alt; role = Role.Image } })
    }
}
