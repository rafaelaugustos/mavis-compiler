import SwiftUI

struct MvCivilDatePicker: View {
    @Binding var value: String
    let label: String
    @State private var open = false
    @State private var draft = Date()

    // A civil day crosses the language boundary as an ISO string. The picker and its
    // formatter use the same calendar and zone, including when the system zone changes.
    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(secondsFromGMT: 0)!
        return calendar
    }()

    static func format(_ date: Date) -> String {
        let day = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", day.year!, day.month!, day.day!)
    }

    static func parse(_ value: String) -> Date? {
        let parts = value.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3, (1...9999).contains(parts[0]),
              let date = calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2])),
              format(date) == value else { return nil }
        return date
    }

    var body: some View {
        Button {
            var local = Self.calendar
            local.timeZone = .current
            let today = local.dateComponents([.year, .month, .day], from: Date())
            draft = Self.parse(value) ?? Self.calendar.date(from: today)!
            open = true
        } label: {
            HStack { Text(verbatim: label); Text(verbatim: value) }
        }
        .popover(isPresented: $open) {
            VStack {
                SwiftUI.DatePicker(selection: $draft, displayedComponents: [.date]) { Text(verbatim: label) }
                    .datePickerStyle(.graphical)
                    .environment(\.calendar, Self.calendar)
                    .environment(\.timeZone, Self.calendar.timeZone)
                HStack {
                    Button("Cancel") { open = false }
                    Button("Done") { value = Self.format(draft); open = false }
                }
            }
            .padding()
        }
    }
}
