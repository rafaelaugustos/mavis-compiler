import type { DefaultTheme } from 'vitepress'

type Status = 'new' | 'updated'

/** The edition these marks belong to. A mark from another edition is no longer shown. */
export const EDITION = '2026.12'

/** What changed in what Typewing compiles, by page. Reviewed at each edition, not at each edit. */
const marks: Record<string, { status: Status; edition: string; what: string }> = {
  'quick-start': {
    status: 'updated',
    edition: '2026.12',
    what: 'npm create @rafaelaugusto/typewing',
  },
  app: {
    status: 'new',
    edition: '2026.12',
    what: 'build --app writes an app that Xcode opens, or one for a Mac',
  },
  example: { status: 'new', edition: '2026.12', what: 'A whole app, with what is written from it' },
  'layout-and-style': {
    status: 'new',
    edition: '2026.12',
    what: 'Layouts place their children as NativeScript does, and scoped CSS is read',
  },
  screens: {
    status: 'new',
    edition: '2026.12',
    what: 'Page, ActionBar and ActionItem, also under v-if',
  },
  glass: { status: 'new', edition: '2026.12', what: 'GlassView and GlassContainer' },
  'strings-and-numbers': {
    status: 'new',
    edition: '2026.12',
    what: 'trim, includes, Number(), toFixed and Math.round as JavaScript has them',
  },
  'objects-and-functions': {
    status: 'updated',
    edition: '2026.12',
    what: 'Interfaces shared from a .ts file',
  },
  components: { status: 'updated', edition: '2026.12', what: 'Objects and arrays as props' },
  'variables-and-arrays': { status: 'updated', edition: '2026.12', what: 'reduce' },
  differences: {
    status: 'updated',
    edition: '2026.12',
    what: 'Bars, scrolled content, glass and a Mac',
  },
  status: { status: 'updated', edition: '2026.12', what: 'Screens, glass, an app' },
}

const words: Record<Status, string> = { new: 'New', updated: 'Updated' }

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
  )

/** VitePress takes HTML for the text of a sidebar item, and plain text for the links below a page. */
export function withStatus(items: DefaultTheme.SidebarItem[]): DefaultTheme.SidebarItem[] {
  return items.map((item) => {
    const next = { ...item }
    if (item.items) next.items = withStatus(item.items)
    const mark = item.link && marks[item.link.replace('/guide/', '')]
    if (!mark || mark.edition !== EDITION) return next
    const label = item.text ?? ''
    const described = escape(`${words[mark.status]} in ${mark.edition}: ${mark.what}`)
    next.text = `<span class="nav-name">${escape(label)}</span><span class="nav-status ${mark.status}" role="img" title="${described}" aria-label="${described}">${words[mark.status]}</span>`
    next.docFooterText = item.docFooterText ?? label
    return next
  })
}
