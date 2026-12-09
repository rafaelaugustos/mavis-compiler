package typewing.generated

import androidx.compose.runtime.*
import java.io.File
import java.io.IOException
import java.security.MessageDigest
import kotlinx.serialization.json.*

internal class TwCodec<T>(val encode: (T) -> JsonElement, val decode: (JsonElement) -> T)

internal object TwCodecs {
    val string = TwCodec<String>({ JsonPrimitive(it) }) { json ->
        require(json.jsonPrimitive.isString)
        json.jsonPrimitive.content
    }
    val boolean = TwCodec<Boolean>({ JsonPrimitive(it) }) { json ->
        require(!json.jsonPrimitive.isString)
        json.jsonPrimitive.boolean
    }
    val integer = TwCodec<Long>({ JsonPrimitive(it) }) { json ->
        require(!json.jsonPrimitive.isString)
        json.jsonPrimitive.long
    }
    val number = TwCodec<Double>(
        { if (it.isFinite()) JsonPrimitive(it) else JsonPrimitive(it.toString()) },
        { json ->
            val number = json.jsonPrimitive.double
            require(!json.jsonPrimitive.isString || !number.isFinite())
            number
        },
    )
    fun <T> list(item: TwCodec<T>) = TwCodec<List<T>>(
        { values -> JsonArray(values.map(item.encode)) },
        { json -> json.jsonArray.map(item.decode) },
    )
}

internal class TwStore(private val directory: File) {
    private fun file(key: String): File {
        val digest = MessageDigest.getInstance("SHA-256").digest(key.toByteArray(Charsets.UTF_8))
        return File(directory, digest.joinToString("") { "%02x".format(it) } + ".json")
    }
    fun <T> read(key: String, codec: TwCodec<T>, initial: () -> T): T {
        val contents = try { twReadEntry(file(key)) } catch (_: IOException) { return initial() }
        return try {
            codec.decode(Json.parseToJsonElement(contents))
        } catch (_: RuntimeException) {
            // A corrupt entry or one written with a different model schema.
            initial()
        }
    }
    fun write(key: String, json: String): Boolean {
        return try {
            directory.mkdirs()
            twWriteEntry(file(key), json)
            true
        } catch (error: IOException) {
            System.err.println("Typewing could not persist $key: $error")
            false
        }
    }
}

@Composable
internal fun <T> TwPersist(store: TwStore, key: String, value: T, codec: TwCodec<T>) {
    // Encoding here observes changes to fields of models as well as list replacements.
    val snapshot = codec.encode(value).toString()
    val last = remember(store, key) { arrayOf(snapshot) }
    SideEffect {
        if (last[0] != snapshot && store.write(key, snapshot)) last[0] = snapshot
    }
}
