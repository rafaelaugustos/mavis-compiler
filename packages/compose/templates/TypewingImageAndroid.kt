package typewing.generated

import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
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

internal fun twDecodeImage(bytes: ByteArray): androidx.compose.ui.graphics.ImageBitmap? {
    val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)
    options.inJustDecodeBounds = false
    options.inSampleSize = 1
    while (maxOf(options.outWidth, options.outHeight) / options.inSampleSize > 4096) options.inSampleSize *= 2
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)?.asImageBitmap()
}
