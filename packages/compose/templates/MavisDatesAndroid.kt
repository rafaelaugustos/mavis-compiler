
internal fun mvDateText(time: Double, locale: String?, skeleton: String?, dateStyle: Int, timeStyle: Int, timeZone: String?): String {
    val language = if (locale == null) java.util.Locale.getDefault() else java.util.Locale.forLanguageTag(locale)
    val format = when {
        skeleton != null -> java.text.SimpleDateFormat(android.text.format.DateFormat.getBestDateTimePattern(language, skeleton), language)
        dateStyle >= 0 && timeStyle >= 0 -> java.text.DateFormat.getDateTimeInstance(dateStyle, timeStyle, language)
        dateStyle >= 0 -> java.text.DateFormat.getDateInstance(dateStyle, language)
        else -> java.text.DateFormat.getTimeInstance(timeStyle, language)
    }
    if (timeZone != null) format.timeZone = java.util.TimeZone.getTimeZone(timeZone)
    return format.format(java.util.Date(time.toLong()))
}
