package mavis.generated

import kotlinx.serialization.json.*

internal class MvCodec<T>(
    private val write: (T, Boolean) -> JsonElement,
    private val read: (JsonElement, Boolean) -> T,
) {
    fun encode(value: T, strict: Boolean = false) = write(value, strict)
    fun decode(value: JsonElement, strict: Boolean = false) = read(value, strict)
}

internal object MvCodecs {
    val string = MvCodec<String>({ v, _ -> JsonPrimitive(v) }) { json, _ ->
        require(json.jsonPrimitive.isString)
        json.jsonPrimitive.content
    }
    val boolean = MvCodec<Boolean>({ v, _ -> JsonPrimitive(v) }) { json, _ ->
        require(!json.jsonPrimitive.isString)
        json.jsonPrimitive.content.toBooleanStrict()
    }
    val integer = MvCodec<Long>({ v, _ -> JsonPrimitive(v) }) { json, strict ->
        require(!json.jsonPrimitive.isString)
        if (strict) json.jsonPrimitive.content.toBigDecimal().longValueExact() else json.jsonPrimitive.long
    }
    val number = MvCodec<Double>({ v, strict ->
        require(!strict || v.isFinite()) { "JSON numbers must be finite" }
        if (v.isFinite()) JsonPrimitive(v) else JsonPrimitive(v.toString())
    }) { json, strict ->
        val number = json.jsonPrimitive.double
        require(if (strict) !json.jsonPrimitive.isString && number.isFinite()
                else !json.jsonPrimitive.isString || !number.isFinite())
        number
    }
    fun <T : Any> optional(item: MvCodec<T>) = MvCodec<T?>(
        { value, strict -> if (value == null) JsonNull else item.encode(value, strict) },
        { json, strict -> if (json is JsonNull) null else item.decode(json, strict) },
    )
    fun <T> list(item: MvCodec<T>) = MvCodec<List<T>>(
        { values, strict -> JsonArray(values.map { item.encode(it, strict) }) },
        { json, strict -> json.jsonArray.map { item.decode(it, strict) } },
    )
    fun <T> record(item: MvCodec<T>) = MvCodec<Map<String, T>>(
        { values, strict -> JsonObject(values.mapValues { item.encode(it.value, strict) }) },
        { json, strict -> json.jsonObject.mapValues { item.decode(it.value, strict) } },
    )
}
