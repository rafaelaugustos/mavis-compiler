import Foundation

@main
struct HTTPProbe {
    @MainActor
    static func main() async throws {
        let base = CommandLine.arguments[1]
        var books: [Catalog.Book] = []
        var errors: [String] = [], fields: [String] = []
        var starts = 0, successes = 0
        func request(_ path: String, _ method: String = "GET", _ decode: Bool = true,
                     query: String? = nil) -> TwRequest {
            TwRequest(method: method, url: base + path, query: query, trigger: 0, refreshable: false,
                      bodyData: { ["POST", "PATCH"].contains(method) ? try JSONEncoder().encode(Catalog.Draft(title: "Kindred")) : nil },
                      receive: { data in if decode { books = try JSONDecoder().decode([Catalog.Book].self, from: data) } },
                      start: { starts += 1 }, success: { successes += 1 },
                      fieldError: { fields.append($0 + ":" + $1) }, error: { errors.append($0) })
        }
        let owner = TwRequest.Owner()
        let slow = owner.run(request("/slow"))
        _ = try await URLSession.shared.data(from: URL(string: base + "/barrier")!)
        await owner.run(request("/books", query: "A+B & café"))?.value
        await slow?.value
        precondition(starts == 2 && successes == 1 && errors.isEmpty)
        precondition(books.count == 1 && books[0].title == "A+B & café" && books[0].price == 10.25)
        for path in ["/invalid", "/missing", "/malformed", "/empty"] {
            await owner.run(request(path))?.value
            precondition(errors.last == "The response does not match the declared JSON type.")
        }
        precondition(books[0].price == 10.25 && successes == 1 && errors.count == 4)
        let write = request("/books", "POST", false)
        owner.observe(.init(url: nil, query: nil, trigger: 0), write)
        precondition(starts == 6) // Mounting a write sends nothing.
        await owner.run(write)?.value
        await owner.run(request("/books/1", "PATCH", false))?.value
        precondition(fields == ["title:Required"] && errors.last == "Check fields")
        await owner.run(request("/books/1", "DELETE", false))?.value
        precondition(successes == 3 && errors.count == 5)
    }
}
