import Foundation

/// The parts of a path of the app, as `profile` and `2` of `/profile/2?tab=posts`.
private func routeParts(_ path: String) -> [Substring] {
    let route = path.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false).first ?? ""
    return route.split(separator: "/")
}

/// Whether a path of the app, as `/profile/2`, is one of a route, as `/profile/:id`.
func routeMatches(route: String, pattern: String) -> Bool {
    let given = routeParts(route)
    let wanted = routeParts(pattern)
    guard given.count == wanted.count else { return false }
    return zip(given, wanted).allSatisfy { part, name in name.hasPrefix(":") || part == name }
}

/// What a path gives a param of its route, as `2` for `id` of `/profile/:id`.
func routeParam(route: String, pattern: String, name: String) -> String {
    let given = routeParts(route)
    guard let at = routeParts(pattern).firstIndex(of: Substring(":" + name)), at < given.count else {
        return ""
    }
    let part = String(given[at])
    return part.removingPercentEncoding ?? part
}
