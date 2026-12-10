package com.example.expenses.util

import java.math.BigDecimal
import java.math.BigInteger
import java.math.MathContext
import java.math.RoundingMode
import kotlin.math.abs
import kotlin.math.floor

internal fun mvTrim(text: String): String = text.trim {
    it in '\u0009'..'\u000d' || it == ' ' || it == '\u00a0' || it == '\u1680' ||
        it in '\u2000'..'\u200a' || it == '\u2028' || it == '\u2029' || it == '\u202f' ||
        it == '\u205f' || it == '\u3000' || it == '\ufeff'
}
private val decimal = Regex("[+-]?(?:(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?|Infinity)")
internal fun mvNumber(text: String): Double {
    val value = mvTrim(text)
    if (value.isEmpty()) return 0.0
    val radix = when (value.take(2).lowercase()) { "0x" -> 16; "0b" -> 2; "0o" -> 8; else -> 0 }
    if (radix != 0) {
        val digits = value.drop(2)
        if (digits.isEmpty() || !digits.all { it.code < 128 && it.digitToIntOrNull(radix) != null }) return Double.NaN
        return BigInteger(digits, radix).toDouble()
    }
    return if (decimal.matches(value)) value.toDoubleOrNull() ?: Double.NaN else Double.NaN
}

internal fun mvText(value: Double): String {
    if (value == 0.0) return "0"
    if (!value.isFinite()) return value.toString()
    if (kotlin.math.abs(value) <= 9007199254740991.0 && value == value.toLong().toDouble()) return value.toLong().toString()
    val exact = BigDecimal(value)
    // Find the shortest decimal that round-trips, including subnormal JVM doubles.
    val shortest = (1..17).asSequence().map { exact.round(MathContext(it, RoundingMode.HALF_EVEN)) }
        .first { it.toDouble() == value }.stripTrailingZeros()
    if (abs(value) >= 1e-6 && abs(value) < 1e21) return shortest.toPlainString()
    val exponent = shortest.precision() - shortest.scale() - 1
    return shortest.movePointLeft(exponent).toPlainString() + "e" + (if (exponent >= 0) "+" else "") + exponent
}

internal fun mvFixed(value: Double, digits: Int): String {
    if (!value.isFinite() || abs(value) >= 1e21) return mvText(value)
    val rounded = BigDecimal(abs(value)).setScale(digits, RoundingMode.HALF_UP)
    return (if (value < 0) "-" else "") + rounded.toPlainString()
}

internal fun mvRound(value: Double): Double {
    if (!value.isFinite() || value == 0.0) return value
    if (value in -0.5..0.0) return -0.0
    val low = floor(value)
    return if (value - low < 0.5) low else low + 1.0
}

internal fun <T> List<T>.mvRemove(start: Long, count: Long): List<T> {
    val first = (if (start < 0) size.toLong() + start else start).coerceIn(0, size.toLong()).toInt()
    val length = count.coerceIn(0, (size - first).toLong()).toInt()
    return take(first) + drop(first + length)
}

internal fun <T> List<T>.mvIndexOf(needle: T, equal: (T, T) -> Boolean): Long =
    indexOfFirst { equal(it, needle) }.toLong()
