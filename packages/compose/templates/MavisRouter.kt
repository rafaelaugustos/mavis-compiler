package mavis.generated

import java.net.URLDecoder

/** The parts of a path of the app, as `profile` and `2` of `/profile/2?tab=posts`. */
private fun routeParts(path: String): List<String> =
    path.substringBefore('?').split('/').filter { it.isNotEmpty() }

/** Whether a path of the app, as `/profile/2`, is one of a route, as `/profile/:id`. */
fun routeMatches(route: String, pattern: String): Boolean {
    val given = routeParts(route)
    val wanted = routeParts(pattern)
    return given.size == wanted.size && given.zip(wanted).all { (part, name) -> name.startsWith(":") || part == name }
}

/** What a path gives a param of its route, as `2` for `id` of `/profile/:id`. */
fun routeParam(route: String, pattern: String, name: String): String {
    val given = routeParts(route)
    val at = routeParts(pattern).indexOf(":$name")
    if (at < 0 || at >= given.size) return ""
    return runCatching { URLDecoder.decode(given[at], "UTF-8") }.getOrDefault(given[at])
}
