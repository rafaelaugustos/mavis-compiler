import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'
import * as vue from 'vue'
import { expect, it, vi } from 'vitest'
import type { Chat, HistoryRow } from '../../../examples/relay/models.js'
import { compile, describeApp } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const entry = join(root, 'examples/relay/Relay.vue')

it('reproduces the full Relay inbox and message histories from the comparison app', () => {
  const { descriptor } = parse(readFileSync(entry, 'utf8'))
  const source = descriptor.scriptSetup!.content + '\nexport { makeInbox, makeHistory }'
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  })
  const fixture = {} as { makeInbox(): Chat[]; makeHistory(chat: Chat): HistoryRow[] }
  const load = (id: string) => {
    if (id === 'vue') return vue
    throw new Error('Unexpected runtime dependency ' + id)
  }
  const setup = new Function('exports', 'require', 'defineEmits', outputText)
  const hash = (rows: unknown[]) => createHash('sha256').update(JSON.stringify(rows)).digest('hex')
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date(2024, 2, 1, 15, 20))
    setup(fixture, load, () => () => {})
    const chats = fixture.makeInbox()
    expect(chats).toHaveLength(2000)
    expect(chats.filter((chat) => chat.archived)).toHaveLength(6)
    // Digests of the original Relay data generator at nitroui-vue 33d20d8, in authored order.
    expect(
      hash(
        chats.map((c) => [
          c.name,
          c.preview,
          c.time,
          c.avatar.split('/').at(-1)!.split('.')[0],
          c.unread,
          c.group,
          c.favorite,
          c.archived,
        ]),
      ),
    ).toBe('7671581b05f25c9ec81efe39bf35b5a27b1778148d53a96e3d3325e1ff52aefc')
    for (const [i, digest] of [
      [0, '80a0ea4f022ce77f2b1d2f72d940d24b23ac19ef627b2ece4c41743b82f4031b'],
      [3, 'a526810aa6a02685d1138913a191fd4a12a4051151fcb15946545ec05ee5e10d'],
      [1999, '0ed49eb69f626d135f577430e89ba574b119663106f28cedb8ece37bc0dd937a'],
    ] as const) {
      const rows = fixture.makeHistory(chats[i]!)
      expect(rows.filter((r) => !r.day)).toHaveLength(10_000)
      expect(rows.filter((r) => r.day)).toHaveLength(126)
      expect(rows.filter((r) => r.photo)).toHaveLength(i === 0 ? 324 : 0)
      expect(hash(rows.map((r) => [r.key, r.day, r.body, r.author, r.mine, r.photo, r.time]))).toBe(
        digest,
      )
    }
  } finally {
    vi.useRealTimers()
  }
})

it(
  'builds the complete Vue Relay project and bundles its images for both native targets',
  { timeout: 60_000 },
  () => {
    for (const target of ['compose', 'swiftui'] as const) {
      const { files, diagnostics } = compile({
        root,
        files: [entry],
        target,
        app: describeApp('Relay'),
      })
      expect(diagnostics).toEqual([])
      expect(files.filter((file) => file.path.endsWith('.jpg'))).toHaveLength(12)
      const app = files.find((file) =>
        file.path.endsWith(target === 'compose' ? '/Relay.kt' : '/Relay.swift'),
      )!.contents
      expect(app).toContain('while ')
      expect(app).toContain('Saturday Hike')
      const model = (name: string) =>
        files.find((f) => f.path.endsWith('/' + name + (target === 'compose' ? '.kt' : '.swift')))!
          .contents
      const chat = model('Chat')
      const history = model('HistoryRow')
      if (target === 'compose') {
        expect(chat.match(/by mutableStateOf/g)).toHaveLength(4)
        expect(chat).toContain('val name: String')
        expect(history).not.toContain('mutableStateOf')
        expect(model('SearchState')).toContain('var text: String by mutableStateOf')
      } else {
        expect(chat.match(/^[ ]+var /gm)).toHaveLength(4)
        expect(chat).toContain('let name: String')
        expect(history).not.toContain('@Observable')
        expect(model('SearchState')).toContain('var text: String')
      }
      if (target === 'compose') {
        expect(app).toContain('mutableListOf<HistoryRow>()')
        expect(app).toContain('rows.add(')
      }
    }
  },
)
