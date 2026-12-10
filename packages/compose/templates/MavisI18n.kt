package mavis.generated

import kotlin.math.abs

internal object MvI18n {
    private var chosen: Pair<List<String>, String>? = null

    val language: String
        get() {
            val preferred = mvPreferredLanguages()
            chosen?.let { (given, tag) -> if (given == preferred) return tag }
            val tag = choose(preferred)
            chosen = preferred to tag
            return tag
        }

    private fun choose(preferred: List<String>): String {
        for (one in preferred) {
            var parts = one.split("-")
            while (parts.isNotEmpty()) {
                val tag = parts.joinToString("-")
                if (mvLanguages.containsKey(tag)) return tag
                parts = parts.dropLast(1)
            }
        }
        for (one in preferred) {
            val base = one.substringBefore("-")
            mvLanguages.keys.sorted().firstOrNull { it.startsWith("$base-") }?.let { return it }
        }
        return mvFallback
    }

    private val loaded = HashMap<String, Map<String, String>>()

    private fun texts(tag: String): Map<String, String> =
        loaded.getOrPut(tag) { mvLanguages[tag]?.invoke() ?: emptyMap() }

    fun t(key: String, values: Map<String, String> = emptyMap(), count: Long? = null): String {
        val tag = language
        val texts = texts(tag)
        val base = texts(mvFallback)
        var text = texts[key] ?: base[key]
        if (count != null) {
            val category =
                if (count == 0L && (texts["$key#zero"] ?: base["$key#zero"]) != null) "zero"
                else plural(count, tag)
            text = texts["$key#$category"] ?: texts["$key#other"]
                ?: base["$key#$category"] ?: base["$key#other"] ?: text
        }
        var written = text ?: key
        for ((name, value) in values) written = written.replace("{$name}", value)
        return written
    }

    fun plural(count: Long, tag: String): String {
        val n = abs(count)
        val ten = n % 10
        val hundred = n % 100
        val few = ten in 2..4 && hundred !in 12..14
        return when (tag.substringBefore("-")) {
            "ja", "zh", "ko", "th", "vi", "id", "ms", "lo", "my", "km" -> "other"
            "fr", "hi", "bn", "fa", "am", "zu", "gu", "kn", "mr" ->
                if (n <= 1) "one"
                else if (n % 1_000_000 == 0L && tag.startsWith("fr")) "many" else "other"
            "pt" ->
                if (tag == "pt-PT") (if (n == 1L) "one" else if (n % 1_000_000 == 0L) "many" else "other")
                else if (n <= 1) "one"
                else if (n % 1_000_000 == 0L) "many" else "other"
            "es", "it", "ca" ->
                if (n == 1L) "one" else if (n != 0L && n % 1_000_000 == 0L) "many" else "other"
            "ru", "uk", "be" -> if (ten == 1L && hundred != 11L) "one" else if (few) "few" else "many"
            "pl" -> if (n == 1L) "one" else if (few) "few" else "many"
            "cs", "sk" -> if (n == 1L) "one" else if (n in 2..4) "few" else "other"
            "hr", "sr", "bs" -> if (ten == 1L && hundred != 11L) "one" else if (few) "few" else "other"
            "lt" ->
                if (hundred in 11..19) "other" else if (ten == 1L) "one" else if (ten >= 2) "few" else "other"
            "lv" ->
                if (ten == 0L || hundred in 11..19) "zero"
                else if (ten == 1L && hundred != 11L) "one" else "other"
            "ro" -> if (n == 1L) "one" else if (n == 0L || hundred in 2..19) "few" else "other"
            "ar" ->
                when {
                    n == 0L -> "zero"
                    n == 1L -> "one"
                    n == 2L -> "two"
                    hundred in 3..10 -> "few"
                    hundred in 11..99 -> "many"
                    else -> "other"
                }
            "he" -> if (n == 1L) "one" else if (n == 2L) "two" else "other"
            else -> if (n == 1L) "one" else "other"
        }
    }
}
