package mavis.generated

/** What `console.log` and its levels write: the standard output, and errors to the standard error. */
object MvLog {
    fun debug(category: String, message: String) = println("[$category] $message")

    fun info(category: String, message: String) = println("[$category] $message")

    fun log(category: String, message: String) = println("[$category] $message")

    fun warn(category: String, message: String) = System.err.println("[$category] warning: $message")

    fun error(category: String, message: String) = System.err.println("[$category] error: $message")
}
