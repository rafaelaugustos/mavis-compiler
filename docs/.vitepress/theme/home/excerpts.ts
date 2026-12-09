import screen from '../../../../examples/expenses/src/Expenses.vue?raw'
import screenSwift from '../../../../examples/expenses/ios/Expenses.swiftpm/Sources/Expenses.swift?raw'

export type Part = 'bar' | 'list' | 'filter' | 'form' | 'totals'

export interface Excerpt {
  label: string
  /** What the part does, in a few words. */
  note: string
  source: string[]
  written: string[]
}

/**
 * Lines of a file of the example, from the first that holds `start`, without their common indent.
 * A start that is no longer there stops the build, so an excerpt never shows what the file lost.
 */
function lines(file: string, start: string, count: number): string[] {
  const all = file.split('\n')
  const first = all.findIndex((line) => line.includes(start))
  if (first === -1) throw new Error(`The example no longer has a line with ${start}`)
  const taken = all.slice(first, first + count)
  const indent = Math.min(
    ...taken.filter((line) => line.trim() !== '').map((line) => line.search(/\S/)),
  )
  return taken.map((line) => line.slice(indent))
}

export const excerpts: Record<Part, Excerpt> = {
  bar: {
    label: 'Bar',
    note: 'Bar items come and go with the form',
    source: lines(screen, '<ActionBar title="Expenses"', 5),
    written: lines(screenSwift, '.navigationTitle(', 16),
  },
  list: {
    label: 'List',
    note: 'A row is given the object and says when it is pressed',
    source: lines(screen, '<ExpenseRow', 7),
    written: lines(screenSwift, 'ForEach(shown', 11),
  },
  filter: {
    label: 'Filter',
    note: 'A switch bound to the state that the list is filtered by',
    source: [
      ...lines(screen, 'const shown = computed', 1),
      '',
      ...lines(screen, '<Switch col="1"', 1),
    ],
    written: [
      ...lines(screenSwift, 'private var shown', 3),
      '',
      ...lines(screenSwift, 'Toggle(isOn: $onlyOpen)', 2),
    ],
  },
  form: {
    label: 'Form',
    note: 'Two fields on glass, read with trim() and Number()',
    source: lines(screen, '<GlassView v-if="isAdding"', 7),
    written: [
      ...lines(screenSwift, 'TextField(text: $title)', 4),
      '',
      ...lines(screenSwift, '.glass(cornerRadius: 26)', 1),
    ],
  },
  totals: {
    label: 'Totals',
    note: 'reduce() sums, toFixed() writes, glass holds them',
    source: [
      ...lines(screen, 'const total = computed', 1),
      '',
      ...lines(screen, '<Label col="0" :text="`${total', 2),
    ],
    written: [
      ...lines(screenSwift, 'private var total', 3),
      '',
      ...lines(screenSwift, 'Text(verbatim: "\\(total.fixed(2))', 1),
      ...lines(screenSwift, '.glass()', 1),
    ],
  },
}
