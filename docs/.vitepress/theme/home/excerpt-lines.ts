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

/** Include a complete native block, including its closing line at the original indentation. */
function block(file: string, start: string, opening = start): string {
  const rows = file.split('\n')
  const first = rows.findIndex((line) => line.includes(start))
  const open = rows.findIndex((line, at) => at >= first && line.includes(opening))
  if (first < 0 || open < 0) throw new Error(`Missing Expenses block: ${opening}`)
  const indent = rows[open]!.match(/^\s*/)![0]
  const end = rows.findIndex((line, at) => at > open && line === indent + '}')
  if (end < 0) throw new Error(`Unclosed Expenses block: ${opening}`)
  return lines(file, start, end - first + 1)
}

/** A source construct such as Toolbar(...), with its matching closing line. */
export function through(file: string, start: string, ending: string): string {
  const rows = file.split('\n')
  const first = rows.findIndex((line) => line.includes(start))
  if (first < 0) throw new Error(`Missing Expenses source: ${start}`)
  const indent = rows[first]!.match(/^\s*/)![0]
  const end = rows.findIndex((line, at) => at >= first && line === indent + ending)
  if (end < 0) throw new Error(`Unclosed Expenses source: ${start}`)
  return lines(file, start, end - first + 1)
}

export function nativeExcerpts(swift: string, kotlin: string) {
  const s = (start: string, count = 1) => lines(swift, start, count)
  const computed = (name: string) =>
    swift.includes(`private var ${name}Cache`)
      ? s(`private var ${name}Cache`, 4)
      : s(`private var ${name}:`, 3)
  const k = (start: string, count = 1) => lines(kotlin, start, count)
  return {
    swift: {
      bar: block(swift, '.navigationTitle(Text(verbatim: "Expenses"))', '.toolbar {'),
      list: block(swift, 'ForEach(shown'),
      filter: [
        computed('shown'),
        s('Toggle(isOn:', swift.includes('Toggle(isOn: Binding') ? 4 : 2),
      ].join('\n\n'),
      form: [
        s('TextField(text:', swift.includes('TextField(text: Binding') ? 11 : 7),
        s('.glass(cornerRadius: 26)'),
      ].join('\n\n'),
      totals: [computed('total'), s('total.fixed(2)'), s('`open`.fixed(2)'), s('.glass()')].join(
        '\n\n',
      ),
    },
    kotlin: {
      bar: block(kotlin, 'Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp)'),
      list: block(kotlin, '__mvState.shown.forEach'),
      filter: [
        k('val shown: List'),
        k(
          'MvToggle(__mvState.onlyOpen',
          kotlin.includes('MvToggle(__mvState.onlyOpen, mvEdit') ? 3 : 1,
        ),
      ].join('\n\n'),
      form: k(
        'MvInput(__mvState.title',
        kotlin.includes('MvInput(__mvState.title, mvEdit') ? 6 : 2,
      ),
      totals: [
        k('val total: Double'),
        k('BasicText((mvFixed(__mvState.total'),
        k('BasicText((mvFixed(__mvState.open'),
      ].join('\n\n'),
    },
  } satisfies Record<'swift' | 'kotlin', Record<Part, string>>
}
