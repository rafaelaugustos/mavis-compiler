import SwiftUI

struct TwTextArea: View {
    @Binding var value: String
    let hint: String

    var body: some View {
        ZStack(alignment: .topLeading) {
            TextEditor(text: $value)
                .accessibilityLabel(Text(verbatim: hint))
            if value.isEmpty {
                Text(verbatim: hint)
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 5)
                    .padding(.top, 8)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .frame(minHeight: 80)
    }
}
