
/** The JVM has no skeletons of date fields, so the fields asked for take the nearest style of the locale. */
internal fun mvDateText(time: Double, locale: String?, skeleton: String?, dateStyle: Int, timeStyle: Int, timeZone: String?): String {
    val language = if (locale == null) java.util.Locale.getDefault() else java.util.Locale.forLanguageTag(locale)
    var date = dateStyle
    var clock = timeStyle
    if (skeleton != null) {
        date = when {
            skeleton.none { it in "yMdE" } -> -1
            skeleton.contains("EEEE") -> java.text.DateFormat.FULL
            skeleton.contains("MMMM") -> java.text.DateFormat.LONG
            skeleton.contains("MMM") || skeleton.contains('E') -> java.text.DateFormat.MEDIUM
            else -> java.text.DateFormat.SHORT
        }
        clock = when {
            skeleton.none { it in "jhHm" } -> -1
            skeleton.contains('s') -> java.text.DateFormat.MEDIUM
            else -> java.text.DateFormat.SHORT
        }
    }
    val format = when {
        date >= 0 && clock >= 0 -> java.text.DateFormat.getDateTimeInstance(date, clock, language)
        date >= 0 -> java.text.DateFormat.getDateInstance(date, language)
        else -> java.text.DateFormat.getTimeInstance(clock, language)
    }
    if (timeZone != null) format.timeZone = java.util.TimeZone.getTimeZone(timeZone)
    return format.format(java.util.Date(time.toLong()))
}
