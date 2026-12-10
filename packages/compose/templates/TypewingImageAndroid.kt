package typewing.generated

import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.IntSize
import java.io.InputStream

@Composable
internal fun twImageOpener(): (String, Boolean) -> InputStream? {
    val context = LocalContext.current.applicationContext
    return remember(context) { { source, asset ->
        if (asset) context.assets.open("typewing/$source")
        else {
            val uri = Uri.parse(source)
            when (uri.scheme?.lowercase()) {
                "file", "content" -> context.contentResolver.openInputStream(uri)
                "data" -> if (source.substringBefore(',').endsWith(";base64", true))
                    Base64.decode(source.substringAfter(','), Base64.DEFAULT).inputStream() else null
                else -> null
            }
        }
    } }
}

/**
 * Decodes every pixel, or every second, fourth and so on, as few as a frame of this size shows,
 * and no more than 4096 across.
 */
internal fun twDecodeImage(bytes: ByteArray, size: IntSize, fill: Boolean): TwDecodedPicture? {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
    val width = options.outWidth
    val height = options.outHeight
    if (width <= 0 || height <= 0) return null
    val across = size.width.toFloat() / width
    val down = size.height.toFloat() / height
    val scale = if (fill) maxOf(across, down) else minOf(across, down)
    var sample = 1
    while (scale * sample * 2 <= 1f) sample *= 2
    while (maxOf(width, height) / sample > 4096) sample *= 2
    options.inJustDecodeBounds = false
    options.inSampleSize = sample
    val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options) ?: return null
    return TwDecodedPicture(bitmap.asImageBitmap(), sample == 1)
}
