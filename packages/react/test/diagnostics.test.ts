import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it } from 'vitest'
import { compile } from '@rafaelaugusto/typewing'

const modules = fileURLToPath(new URL('../../../node_modules', import.meta.url))
const roots: string[] = []

function project(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'typewing-tsx-'))
  roots.push(root)
  symlinkSync(modules, join(root, 'node_modules'))
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, name), text)
  return root
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true })
})

const imports = [
  "import { useState, useRef, useEffect, useMemo, useReducer } from 'react'",
  "import { Text, Input, Column } from '@rafaelaugusto/typewing-react/ui'",
].join('\n')

it.each([
  ['const [v, set] = useState(0); return <Text onClick={() => set("bad")} />', 'typescript'],
  [
    'const [value] = useReducer((v: number) => v + 1, 0); return <Text>{value}</Text>',
    'unsupported-hook',
  ],
  ['useEffect(() => {}); return <Text />', 'unsupported-watch'],
  ['useEffect(() => { return () => {} }, []); return <Text />', 'unsupported-effect-cleanup'],
  ['const r = useRef(5); return <Text>{r.current}</Text>', 'unsupported-ref'],
  [
    'const [person] = useState({name:"A"}); const old = useRef(person); return <Text />',
    'unsupported-initializer',
  ],
  [
    'const r = useRef(5); function get() { return r.current } return <Text>{get()}</Text>',
    'unsupported-ref',
  ],
  ['return <div />', 'unknown-element'],
])('reports %s at the authored TSX line', (body, code) => {
  const root = project({ 'App.tsx': `${imports}\nexport default function App() {\n${body}\n}` })
  const result = compile({ root, files: ['App.tsx'] })
  expect(result.files).toEqual([])
  expect(result.diagnostics).toContainEqual(
    expect.objectContaining({
      code,
      span: expect.objectContaining({
        file: 'App.tsx',
        start: expect.objectContaining({ line: 4 }),
      }),
    }),
  )
})

it('uses import aliases and destructured callback props across components', () => {
  const root = project({
    'App.tsx': `import * as R from 'react'
import Child from './Child'
export default function App() {
  const [count, setCount] = R.useState(0)
  return <Child count={count} onSelect={setCount} />
}`,
    'Child.tsx': `import { Button as Press } from '@rafaelaugusto/typewing-react/ui'
import { useState } from 'react'
interface Props { count: number; onSelect: (amount: number) => void }
export default ({count: current, onSelect: select}: Props) => {
  const [count] = useState(1)
  return <Press onClick={() => select(current + count)}>{current}</Press>
}`,
  })
  for (const target of ['swiftui', 'compose'] as const) {
    const result = compile({ root, files: ['App.tsx'], target })
    expect(result.diagnostics).toEqual([])
    expect(result.files.some((file) => file.contents.includes('Child.tsx'))).toBe(true)
  }
})

it('reports the stylesheet that contains an unsupported declaration', () => {
  const root = project({
    'App.tsx': `${imports}\nimport './App.css'\nexport default () => <Text className="title">Title</Text>`,
    'App.css': '.title {\n display: flex;\n}',
  })
  const result = compile({ root, files: ['App.tsx'] })
  expect(result.files).toEqual([])
  expect(result.diagnostics.some((d) => d.span.file === 'App.css' && d.span.start.line === 2)).toBe(
    true,
  )
})

it('refuses a component cycle and mixed root extensions before native emission', () => {
  const root = project({
    'App.tsx': "import Child from './Child'\nexport default function App() { return <Child /> }",
    'Child.tsx': "import App from './App'\nexport default function Child() { return <App /> }",
  })
  expect(compile({ root, files: ['App.tsx'] }).diagnostics.map((d) => d.code)).toContain(
    'unsupported-import',
  )
  expect(compile({ root, files: ['App.tsx', 'Child.vue'] }).diagnostics.map((d) => d.code)).toEqual(
    ['unsupported-source'],
  )
})
