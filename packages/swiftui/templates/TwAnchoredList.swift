import SwiftUI

private struct TwScrollCommand<ID: Hashable>: Equatable {
    var target: ID?
    var trigger: Double
}

private struct TwListFootprint<ID: Hashable>: Equatable {
    let last: ID?
    let height: CGFloat
    let nearEnd: Bool
}

struct TwAnchoredList<Items: RandomAccessCollection, ID: Hashable & Sendable, Row: View>: View {
    typealias Item = Items.Element
    let items: Items
    let id: KeyPath<Item, ID>
    let initialEnd: Bool
    let followEnd: Bool
    let target: ID?
    let alignment: UnitPoint
    let trigger: Double
    @ViewBuilder var row: (Item) -> Row
    @State private var visible: ID?
    @State private var space = UUID()
    @State private var previous: TwListFootprint<ID>?
    @State private var initialized = false

    var body: some View {
        let last = items.last?[keyPath: id]
        GeometryReader { viewport in
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach(items, id: id) { item in row(item) }
                    }
                    .scrollTargetLayout()
                    .onGeometryChange(for: TwListFootprint<ID>.self) { geometry in
                        let end = geometry.frame(in: .named(space)).maxY
                        return TwListFootprint(last: last, height: viewport.size.height, nearEnd: end <= viewport.size.height + 24)
                    } action: { next in
                        let old = previous
                        previous = next
                        guard let last = next.last else { initialized = false; return }
                        if !initialized {
                            initialized = true
                            if let target, items.contains(where: { $0[keyPath: id] == target }) {
                                proxy.scrollTo(target, anchor: alignment)
                            } else if initialEnd { proxy.scrollTo(last, anchor: .bottom) }
                        } else if followEnd, let old, old.nearEnd,
                                  old.last != last || old.height != next.height {
                            proxy.scrollTo(last, anchor: .bottom)
                        }
                    }
                }
                .coordinateSpace(name: space)
                .scrollPosition(id: $visible)
                .onChange(of: TwScrollCommand(target: target, trigger: trigger)) { _, command in
                    if let target = command.target, items.contains(where: { $0[keyPath: id] == target }) {
                        proxy.scrollTo(target, anchor: alignment)
                    }
                }
            }
        }
    }
}
