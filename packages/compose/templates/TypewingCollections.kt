package typewing.generated

internal fun <T> List<T>.twAt(index: Double): T? {
    if (index < 0 || index >= size || index % 1.0 != 0.0) return null
    return this[index.toInt()]
}

private fun twPosition(value: Double, size: Int): Int {
    val whole = if (value.isNaN()) 0.0 else kotlin.math.truncate(value)
    return (if (whole < 0) kotlin.math.max(size + whole, 0.0) else kotlin.math.min(whole, size.toDouble())).toInt()
}

internal fun <T> List<T>.twSlice(start: Double, end: Double = Double.POSITIVE_INFINITY): List<T> {
    val first = twPosition(start, size)
    val last = twPosition(end, size)
    return if (first < last) subList(first, last).toList() else emptyList()
}

internal fun String.twSlice(start: Double, end: Double = Double.POSITIVE_INFINITY): String {
    val first = twPosition(start, length)
    val last = twPosition(end, length)
    return if (first < last) substring(first, last) else ""
}

// A merge sort keeps equal elements in order and, unlike TimSort, never throws on a comparison that contradicts itself.
internal fun <T> List<T>.twSorted(after: (T, T) -> Boolean): List<T> {
    var items = toMutableList()
    var merged = toMutableList()
    var width = 1
    while (width < items.size) {
        var start = 0
        while (start < items.size) {
            val middle = minOf(start + width, items.size)
            val end = minOf(start + 2 * width, items.size)
            var left = start
            var right = middle
            for (at in start until end) {
                if (right < end && (left == middle || after(items[left], items[right]))) {
                    merged[at] = items[right++]
                } else {
                    merged[at] = items[left++]
                }
            }
            start = end
        }
        val swap = items
        items = merged
        merged = swap
        width *= 2
    }
    return items
}

internal fun twModulo(a: Long, b: Long): Long {
    val r = a % b
    return if (r >= 0) r else if (b > 0) r + b else r - b
}

internal fun twModulo(a: Double, b: Double): Double {
    val r = a % b
    return if (r == 0.0) 0.0 else if (r < 0) r + kotlin.math.abs(b) else r
}
