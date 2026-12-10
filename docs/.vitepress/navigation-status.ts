import type { DefaultTheme } from 'vitepress'

type Status = 'new' | 'updated'

/** The latest release on npm. A page is marked for what that release brought to it. */
export const RELEASE = '0.3.0'

/** What changed in what Mavis Compiler compiles, by page. Reviewed at each release, not at each edit. */
const marks: Record<string, { status: Status; release: string; what: string }> = {
  'project-layout': {
    status: 'new',
    release: '0.3.0',
    what: 'Generated files in Apple’s and Google’s project structure',
  },
  'native-code': {
    status: 'new',
    release: '0.4.0',
    what: 'Views and functions written in Swift and Kotlin',
  },
  http: { status: 'new', release: '0.3.0', what: 'Typed JSON with Request and request()' },
  forms: { status: 'new', release: '0.3.0', what: 'Form, Section, Progress and input options' },
  storage: { status: 'new', release: '0.3.0', what: 'stored(key, initial)' },
  tabs: { status: 'new', release: '0.3.0', what: 'Tabs with a navigation path each' },
  search: { status: 'new', release: '0.3.0', what: 'Search on a Screen' },
  dates: { status: 'new', release: '0.3.0', what: 'DatePicker' },
  pressable: { status: 'new', release: '0.3.0', what: 'Pressable' },
  'list-position': { status: 'new', release: '0.3.0', what: 'List anchors and scroll position' },
  images: { status: 'new', release: '0.3.0', what: 'Bundled and URI images' },
  editor: { status: 'new', release: '0.3.0', what: 'Completion and checks in Vue editors' },
  components: {
    status: 'updated',
    release: '0.3.0',
    what: 'Slots, defaults, v-model on a component and reactive',
  },
  screens: {
    status: 'updated',
    release: '0.3.0',
    what: 'Typed navigation paths and app-defined screens',
  },
  inputs: { status: 'updated', release: '0.3.0', what: 'TextArea, focus and disabled actions' },
  'variables-and-arrays': {
    status: 'updated',
    release: '0.3.0',
    what: 'for…of, destructuring, find, slice, sort and counted loops',
  },
  'strings-and-numbers': {
    status: 'updated',
    release: '0.3.0',
    what: 'split, Math.max and Math.min',
  },
  numbers: { status: 'updated', release: '0.3.0', what: 'Remainder' },
  'layout-and-style': {
    status: 'updated',
    release: '0.3.0',
    what: 'Spacing and proportional maximum width',
  },
  reactivity: {
    status: 'updated',
    release: '0.3.0',
    what: 'Cached computed values and watchers before the first frame',
  },
  status: {
    status: 'updated',
    release: '0.3.0',
    what: 'What 0.3.0 brought',
  },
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
    if (!mark || mark.release !== RELEASE) return next
    const label = item.text ?? ''
    const described = escape(`${words[mark.status]} in ${mark.release}: ${mark.what}`)
    next.text = `<span class="nav-name">${escape(label)}</span><span class="nav-status ${mark.status}" role="img" title="${described}" aria-label="${described}">${words[mark.status]}</span>`
    next.docFooterText = item.docFooterText ?? label
    return next
  })
}
