import Foundation

@main
struct StorageProbe {
    static func main() throws {
        let folder = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                 appropriateFor: nil, create: true)
            .appendingPathComponent(CommandLine.arguments[2], isDirectory: true)
        let key = "books/読み"
        switch CommandLine.arguments[1] {
        case "write":
            let book = Book(title: "Solaris", read: false)
            book.read = true
            TypewingStorage.write(TypewingStorage.snapshot([book]), key: key)
            TypewingStorage.write(TypewingStorage.snapshot("Unread"), key: "filter")
        case "restore":
            let books: [Book] = TypewingStorage.read(key, default: [])
            precondition(books.count == 1 && books[0].read && books[0].title == "Solaris")
            precondition(TypewingStorage.read("filter", default: "All") == "Unread")
            TypewingStorage.write(TypewingStorage.snapshot(42), key: key)
        case "fallback":
            defer { try? FileManager.default.removeItem(at: folder) }
            let books = TypewingStorage.read(key, default: [Book(title: "Default", read: false)])
            precondition(books.count == 1 && books[0].title == "Default")
            precondition(TypewingStorage.read("filter", default: "All") == "Unread")
        default:
            preconditionFailure("Unexpected storage test mode")
        }
    }
}
