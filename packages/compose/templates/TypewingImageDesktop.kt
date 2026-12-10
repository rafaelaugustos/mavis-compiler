package typewing.generated

import androidx.compose.runtime.*
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.unit.IntSize
import org.jetbrains.skia.Image
import java.io.File
import java.io.InputStream
import java.net.URI
import java.util.Base64

private object TwImageResources

@Composable
internal fun twImageOpener(): (String, Boolean) -> InputStream? = remember {
    { source, asset ->
        if (asset) TwImageResources::class.java.getResourceAsStream("/typewing/$source")
        else when (URI(source).scheme?.lowercase()) {
            "file" -> File(URI(source)).inputStream()
            "data" -> if (source.substringBefore(',').endsWith(";base64", true))
                Base64.getDecoder().decode(source.substringAfter(',')).inputStream() else null
            else -> null
        }
    }
}

internal fun twDecodeImage(bytes: ByteArray, size: IntSize, fill: Boolean): TwDecodedPicture =
    TwDecodedPicture(Image.makeFromEncoded(bytes).use { it.toComposeImageBitmap() }, true)
