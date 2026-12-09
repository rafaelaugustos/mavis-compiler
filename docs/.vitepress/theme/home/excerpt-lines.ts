export type Part = 'bar' | 'list' | 'filter' | 'form' | 'totals'

/** An anchor missing from a source file fails the build or its native snapshot test. */
export function lines(file: string, start: string, count: number, before = 0): string {
  const all = file.split('\n')
  const at = all.findIndex((line) => line.includes(start))
  if (at < 0) throw new Error(`The Expenses example no longer contains ${start}`)
  const taken = all.slice(at - before, at - before + count)
  const indent = Math.min(...taken.filter((s) => s.trim()).map((s) => s.search(/\S/)))
  return taken.map((s) => s.slice(indent)).join('\n')
}

export function nativeExcerpts(swift: string, kotlin: string) {
  const s = (start: string, count = 1) => lines(swift, start, count)
  const k = (start: string, count = 1) => lines(kotlin, start, count)
  return {
    swift: {
      bar: s('.navigationTitle(Text(verbatim: "Expenses"))', 9),
      list: s('ForEach(shown', 8),
      filter: [
        s('private var shown', 3),
        s('Toggle(isOn:', swift.includes('Toggle(isOn: Binding') ? 4 : 2),
      ].join('\n\n'),
      form: [
        s('TextField(text:', swift.includes('TextField(text: Binding') ? 11 : 7),
        s('.glass(cornerRadius: 26)'),
      ].join('\n\n'),
      totals: [
        s('private var total', 3),
        s('total.fixed(2)'),
        s('`open`.fixed(2)'),
        s('.glass()'),
      ].join('\n\n'),
    },
    kotlin: {
      bar: k('TwAction("Add"', 3),
      list: k('__twState.shown.forEach', 8),
      filter: [
        k('val shown: List'),
        k(
          'TwToggle(__twState.onlyOpen',
          kotlin.includes('TwToggle(__twState.onlyOpen, twEdit') ? 3 : 1,
        ),
      ].join('\n\n'),
      form: k(
        'TwInput(__twState.title',
        kotlin.includes('TwInput(__twState.title, twEdit') ? 6 : 2,
      ),
      totals: [
        k('val total: Double'),
        k('BasicText((twFixed(__twState.total'),
        k('BasicText((twFixed(__twState.open'),
      ].join('\n\n'),
    },
  } satisfies Record<'swift' | 'kotlin', Record<Part, string>>
}
