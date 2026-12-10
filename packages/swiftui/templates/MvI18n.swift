import Foundation

enum MvI18n {
    static let language: String = {
        for preferred in Locale.preferredLanguages {
            var parts = preferred.split(separator: "-").map(String.init)
            while !parts.isEmpty {
                let tag = parts.joined(separator: "-")
                if languages[tag] != nil { return tag }
                parts.removeLast()
            }
        }
        for preferred in Locale.preferredLanguages {
            let base = preferred.split(separator: "-").first.map(String.init) ?? preferred
            if let tag = languages.keys.sorted().first(where: { $0.hasPrefix("\(base)-") }) {
                return tag
            }
        }
        return fallback
    }()

    static func t(_ key: String, _ values: [String: String] = [:], count: Int? = nil) -> String {
        let texts = languages[language] ?? [:]
        let base = languages[fallback] ?? [:]
        var text = texts[key] ?? base[key]
        if let count {
            let category = count == 0 && (texts["\(key)#zero"] ?? base["\(key)#zero"]) != nil
                ? "zero" : plural(count, language)
            text = texts["\(key)#\(category)"] ?? texts["\(key)#other"]
                ?? base["\(key)#\(category)"] ?? base["\(key)#other"] ?? text
        }
        var written = text ?? key
        for (name, value) in values {
            written = written.replacingOccurrences(of: "{\(name)}", with: value)
        }
        return written
    }

    static func plural(_ count: Int, _ tag: String) -> String {
        let n = abs(count)
        let ten = n % 10
        let hundred = n % 100
        let few = (2...4).contains(ten) && !(12...14).contains(hundred)
        switch tag.split(separator: "-").first.map(String.init) ?? tag {
        case "ja", "zh", "ko", "th", "vi", "id", "ms", "lo", "my", "km":
            return "other"
        case "fr", "hi", "bn", "fa", "am", "zu", "gu", "kn", "mr":
            if n <= 1 { return "one" }
            return n != 0 && n % 1_000_000 == 0 && tag.hasPrefix("fr") ? "many" : "other"
        case "pt":
            if tag == "pt-PT" { return n == 1 ? "one" : (n % 1_000_000 == 0 ? "many" : "other") }
            if n <= 1 { return "one" }
            return n % 1_000_000 == 0 ? "many" : "other"
        case "es", "it", "ca":
            if n == 1 { return "one" }
            return n != 0 && n % 1_000_000 == 0 ? "many" : "other"
        case "ru", "uk", "be":
            if ten == 1 && hundred != 11 { return "one" }
            return few ? "few" : "many"
        case "pl":
            if n == 1 { return "one" }
            return few ? "few" : "many"
        case "cs", "sk":
            if n == 1 { return "one" }
            return (2...4).contains(n) ? "few" : "other"
        case "hr", "sr", "bs":
            if ten == 1 && hundred != 11 { return "one" }
            return few ? "few" : "other"
        case "lt":
            if (11...19).contains(hundred) { return "other" }
            if ten == 1 { return "one" }
            return ten >= 2 ? "few" : "other"
        case "lv":
            if ten == 0 || (11...19).contains(hundred) { return "zero" }
            return ten == 1 && hundred != 11 ? "one" : "other"
        case "ro":
            if n == 1 { return "one" }
            return n == 0 || (2...19).contains(hundred) ? "few" : "other"
        case "ar":
            switch n {
            case 0: return "zero"
            case 1: return "one"
            case 2: return "two"
            default:
                if (3...10).contains(hundred) { return "few" }
                return (11...99).contains(hundred) ? "many" : "other"
            }
        case "he":
            if n == 1 { return "one" }
            return n == 2 ? "two" : "other"
        default:
            return n == 1 ? "one" : "other"
        }
    }
}
