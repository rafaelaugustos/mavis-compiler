package typewing.generated

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.*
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

@Composable
internal fun TwPicture(source: String, asset: Boolean, alt: String, fill: Boolean, modifier: Modifier) {
    val openLocal = twImageOpener()
    key(source, asset, openLocal) {
        val bitmap by produceState<ImageBitmap?>(null) {
            value = withContext(Dispatchers.IO) {
                try {
                    val stream = if (asset) source.takeIf { it.isNotEmpty() }?.let { openLocal(it, true) } else {
                        val uri = URI(source)
                        when (uri.scheme?.lowercase()) {
                            "http", "https" -> {
                                val connection = uri.toURL().openConnection() as HttpURLConnection
                                try {
                                    connection.connectTimeout = 10000
                                    connection.readTimeout = 15000
                                    return@withContext twDecodeImage(connection.inputStream.pictureBytes())
                                } finally { connection.disconnect() }
                            }
                            else -> openLocal(source, false)
                        }
                    }
                    stream?.let { twDecodeImage(it.pictureBytes()) }
                } catch (cancel: CancellationException) { throw cancel }
                  catch (_: Exception) { null }
            }
        }
        val image = bitmap
        if (image != null) Image(image, alt.ifEmpty { null }, modifier.clipToBounds(),
            contentScale = if (fill) ContentScale.Crop else ContentScale.Fit)
        else Box(modifier.semantics { if (alt.isNotEmpty()) { contentDescription = alt; role = Role.Image } })
    }
}
