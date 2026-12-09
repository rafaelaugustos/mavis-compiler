package typewing.generated

import kotlinx.serialization.json.*

internal class TwCodec<T>(
    private val write: (T, Boolean) -> JsonElement,
    private val read: (JsonElement, Boolean) -> T,
) {
    fun encode(value: T, strict: Boolean = false) = write(value, strict)
    fun decode(value: JsonElement, strict: Boolean = false) = read(value, strict)
}

internal object TwCodecs {
    val string = TwCodec<String>({ v, _ -> JsonPrimitive(v) }) { json, _ ->
        require(json.jsonPrimitive.isString)
        json.jsonPrimitive.content
    }
    val boolean = TwCodec<Boolean>({ v, _ -> JsonPrimitive(v) }) { json, _ ->
        require(!json.jsonPrimitive.isString)
        json.jsonPrimitive.content.toBooleanStrict()
    }
    val integer = TwCodec<Long>({ v, _ -> JsonPrimitive(v) }) { json, strict ->
        require(!json.jsonPrimitive.isString)
        if (strict) json.jsonPrimitive.content.toBigDecimal().longValueExact() else json.jsonPrimitive.long
    }
    val number = TwCodec<Double>({ v, strict ->
        require(!strict || v.isFinite()) { "JSON numbers must be finite" }
        if (v.isFinite()) JsonPrimitive(v) else JsonPrimitive(v.toString())
    }) { json, strict ->
        val number = json.jsonPrimitive.double
        require(if (strict) !json.jsonPrimitive.isString && number.isFinite()
                else !json.jsonPrimitive.isString || !number.isFinite())
        number
    }
    fun <T> list(item: TwCodec<T>) = TwCodec<List<T>>(
        { values, strict -> JsonArray(values.map { item.encode(it, strict) }) },
        { json, strict -> json.jsonArray.map { item.decode(it, strict) } },
    )
}
