package typewing.generated

internal fun <T> List<T>.twAt(index: Double): T? {
    if (index < 0 || index >= size || index % 1.0 != 0.0) return null
    return this[index.toInt()]
}

internal fun twModulo(a: Long, b: Long): Long {
    val r = a % b
    return if (r >= 0) r else if (b > 0) r + b else r - b
}

internal fun twModulo(a: Double, b: Double): Double {
    val r = a % b
    return if (r == 0.0) 0.0 else if (r < 0) r + kotlin.math.abs(b) else r
}
