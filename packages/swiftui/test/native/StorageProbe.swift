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
            MavisStorage.save([book], key: key)
            MavisStorage.save("Unread", key: "filter")
            MavisStorage.finish()
        case "restore":
            let books: [Book] = MavisStorage.read(key, default: [])
            precondition(books.count == 1 && books[0].read && books[0].title == "Solaris")
            precondition(MavisStorage.read("filter", default: "All") == "Unread")
            MavisStorage.save(42, key: key)
            MavisStorage.finish()
        case "fallback":
            defer { try? FileManager.default.removeItem(at: folder) }
            let books = MavisStorage.read(key, default: [Book(title: "Default", read: false)])
            precondition(books.count == 1 && books[0].title == "Default")
            precondition(MavisStorage.read("filter", default: "All") == "Unread")
        default:
            preconditionFailure("Unexpected storage test mode")
        }
    }
}
