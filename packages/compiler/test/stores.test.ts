import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const made: string[] = []

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(root, '.mavis-stores-'))
  made.push(dir)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  return dir
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function build(dir: string, entry: string, target: Target) {
  return compile({
    root: dir,
    files: [join(dir, entry)],
    target,
    app: { name: 'Shop', identifier: 'com.example.shop' },
  })
}

const file = (result: ReturnType<typeof build>, name: string) =>
  result.files.find(({ path }) => path.endsWith(`/${name}`))?.contents ?? ''

const item = `export interface Item {
  name: string
  price: number
}
`

const vue: Record<string, string> = {
  'item.ts': item,
  'cart.ts': `import { computed, ref } from 'vue'
import type { Item } from './item'

export const items = ref<Item[]>([])
export const total = computed(() => items.value.reduce((sum, item) => sum + item.price, 0))

export function add(item: Item) {
  items.value.push(item)
}

export function clear() {
  items.value = []
}
`,
  'App.vue': `<script setup lang="ts">
import { items, add, clear } from './cart'
import Summary from './Summary.vue'
</script>

<template>
  <Column>
    <Text :text="'Items: ' + items.length" />
    <Button text="Add" @click="add({ name: 'Tea', price: 4 })" />
    <Button text="Clear" @click="clear" />
    <Summary />
  </Column>
</template>
`,
  'Summary.vue': `<script setup lang="ts">
import { computed } from 'vue'
import { items, total } from './cart'

const label = computed(() => 'Total: ' + total.value + ' for ' + items.value.length)
</script>

<template>
  <Text :text="label" />
</template>
`,
}

const pinia: Record<string, string> = {
  'item.ts': item,
  'stores/cart.ts': `import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Item } from '../item'

export const useCartStore = defineStore('cart', () => {
  const items = ref<Item[]>([])
  const total = computed(() => items.value.reduce((sum, item) => sum + item.price, 0))

  function add(item: Item) {
    items.value.push(item)
  }

  function clear() {
    items.value = []
  }

  return { items, total, add, clear }
})
`,
  'App.vue': `<script setup lang="ts">
import { useCartStore } from './stores/cart'
import Summary from './Summary.vue'

const cart = useCartStore()
</script>

<template>
  <Column>
    <Text :text="'Items: ' + cart.items.length" />
    <Button text="Add" @click="cart.add({ name: 'Tea', price: 4 })" />
    <Button text="Clear" @click="cart.clear" />
    <Summary />
  </Column>
</template>
`,
  'Summary.vue': `<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useCartStore } from './stores/cart'

const { items, total } = storeToRefs(useCartStore())
const label = computed(() => 'Total: ' + total.value + ' for ' + items.value.length)
</script>

<template>
  <Text :text="label" />
</template>
`,
}

const react: Record<string, string> = {
  'item.ts': item,
  'cart.tsx': `import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Item } from './item'

interface Cart {
  items: Item[]
  total: number
  add: (item: Item) => void
  clear: () => void
}

const CartContext = createContext<Cart | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const total = items.reduce((sum, item) => sum + item.price, 0)

  function add(item: Item) {
    setItems([...items, item])
  }

  function clear() {
    setItems([])
  }

  return <CartContext.Provider value={{ items, total, add, clear }}>{children}</CartContext.Provider>
}

export function useCart(): Cart {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart is used inside CartProvider')
  return cart
}
`,
  'App.tsx': `import { CartProvider } from './cart'
import Shop from './Shop'

export default function App() {
  return (
    <CartProvider>
      <Shop />
    </CartProvider>
  )
}
`,
  'Shop.tsx': `import { Button, Column, Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { useCart } from './cart'
import Summary from './Summary'

export default function Shop() {
  const { items, add, clear } = useCart()
  return (
    <Column>
      <Text>{'Items: ' + items.length}</Text>
      <Button onClick={() => add({ name: 'Tea', price: 4 })}>Add</Button>
      <Button onClick={clear}>Clear</Button>
      <Summary />
    </Column>
  )
}
`,
  'Summary.tsx': `import { Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { useCart } from './cart'

export default function Summary() {
  const cart = useCart()
  return <Text>{'Total: ' + cart.total + ' for ' + cart.items.length}</Text>
}
`,
}

const zustand: Record<string, string> = {
  'item.ts': item,
  'cart.ts': `import { create } from 'zustand'
import type { Item } from './item'

interface Cart {
  items: Item[]
  total: number
  add: (item: Item) => void
  clear: () => void
}

export const useCartStore = create<Cart>()((set) => ({
  items: [],
  total: 0,
  add: (item) => set((state) => ({ items: [...state.items, item], total: state.total + item.price })),
  clear: () => set({ items: [], total: 0 }),
}))
`,
  'App.tsx': `import { Column } from '@rafaelaugusto/mavis-compiler-react/ui'
import Shop from './Shop'

export default function App() {
  return (
    <Column>
      <Shop />
    </Column>
  )
}
`,
  'Shop.tsx': `import { Button, Column, Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { useCartStore } from './cart'
import Summary from './Summary'

export default function Shop() {
  const items = useCartStore((state) => state.items)
  const { add, clear } = useCartStore()
  return (
    <Column>
      <Text>{'Items: ' + items.length}</Text>
      <Button onClick={() => add({ name: 'Tea', price: 4 })}>Add</Button>
      <Button onClick={clear}>Clear</Button>
      <Summary />
    </Column>
  )
}
`,
  'Summary.tsx': `import { Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { useCartStore } from './cart'

export default function Summary() {
  const cart = useCartStore()
  return <Text>{'Total: ' + cart.total + ' for ' + cart.items.length}</Text>
}
`,
}

describe.each([
  { name: 'a Vue store', files: vue, entry: 'App.vue', shows: 'App.swift', derived: true },
  {
    name: 'a Zustand store',
    files: zustand,
    entry: 'App.tsx',
    shows: 'Shop.swift',
    derived: false,
  },
  { name: 'a Pinia store', files: pinia, entry: 'App.vue', shows: 'App.swift', derived: true },
  { name: 'a React context', files: react, entry: 'App.tsx', shows: 'Shop.swift', derived: true },
])('state that every screen shares, in $name', ({ files, entry, shows, derived }) => {
  it('is one observable object for the whole app in Swift', () => {
    const result = build(project(files), entry, 'swiftui')
    expect(result.diagnostics).toEqual([])
    const store = file(result, 'CartStore.swift')
    expect(store).toContain('@Observable\nfinal class CartStore {')
    expect(store).toContain('static let shared = CartStore()')
    expect(store).toContain('var items: [Item] = []')
    expect(store).toContain(derived ? 'var total: Int {' : 'var total: Int = 0')
    expect(file(result, shows)).toContain(
      'Text(verbatim: "Items: \\(CartStore.shared.items.count)")',
    )
    expect(file(result, shows)).toContain(
      'private func clear() {\n        CartStore.shared.items = []',
    )
    expect(file(result, 'Summary.swift')).toContain('CartStore.shared.total')
  })

  it('is an object whose states Compose observes in Kotlin', () => {
    const result = build(project(files), entry, 'compose')
    expect(result.diagnostics).toEqual([])
    const store = file(result, 'CartStore.kt')
    expect(store).toContain('object CartStore {')
    expect(store).toContain('var items: List<Item> by mutableStateOf(listOf<Item>())')
    expect(store).toContain(
      derived ? 'val total: Long get() =' : 'var total: Long by mutableStateOf(0L)',
    )
    expect(result.files.map(({ contents }) => contents).join('\n')).toContain('CartStore.items = ')
  })

  it.skipIf(!hasSwift)('type-checks in Swift', { timeout: 120_000 }, () => {
    const dir = project(files)
    const result = build(dir, entry, 'swiftui')
    const out = join(dir, 'out')
    const paths = result.files
      .filter(({ path }) => path.endsWith('.swift') && path.includes('/Sources/'))
      .map(({ path, contents }) => {
        const written = join(out, path)
        mkdirSync(dirname(written), { recursive: true })
        writeFileSync(written, contents)
        return written
      })
    expect(typecheck(paths).stderr).toBe('')
  })
})

describe('what a store takes', () => {
  it('binds a ref of a Vue store with v-model', () => {
    const result = build(
      project({
        'settings.ts': `import { ref } from 'vue'

export const name = ref('')
`,
        'App.vue': `<script setup lang="ts">
import { name } from './settings'
</script>

<template>
  <Input v-model="name" placeholder="Name" />
</template>
`,
      }),
      'App.vue',
      'swiftui',
    )
    expect(result.diagnostics).toEqual([])
    expect(file(result, 'App.swift')).toContain('Bindable(SettingsStore.shared).name')
  })

  it('takes useMemo and setters from a React provider', () => {
    const result = build(
      project({
        'counter.tsx': `import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

const CounterContext = createContext({ count: 0, doubled: 0, setCount: (count: number) => {} })

export function CounterProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0)
  const doubled = useMemo(() => count * 2, [count])
  return <CounterContext.Provider value={{ count, doubled, setCount }}>{children}</CounterContext.Provider>
}

export const useCounter = () => useContext(CounterContext)
`,
        'App.tsx': `import { Button, Text } from '@rafaelaugusto/mavis-compiler-react/ui'
import { useCounter } from './counter'

export default function App() {
  const { count, doubled, setCount } = useCounter()
  return <Button onClick={() => setCount(count + 1)}>{'Doubled: ' + doubled}</Button>
}
`,
      }),
      'App.tsx',
      'swiftui',
    )
    expect(result.diagnostics).toEqual([])
    expect(file(result, 'CounterStore.swift')).toContain('var doubled: Int {')
    expect(file(result, 'App.swift')).toContain('CounterStore.shared.count = render_count + 1')
  })
})

describe('what is refused about stores', () => {
  it('says where a store is refused, and refuses what reads it', () => {
    const result = build(
      project({
        'App.vue': `<script setup lang="ts">
import { count } from './counter'
</script>

<template>
  <Text :text="'Count: ' + count" />
</template>
`,
        'counter.ts': `import { ref } from 'vue'

export const count = ref(0)
export let label = 'Count'
`,
      }),
      'App.vue',
      'swiftui',
    )
    expect(result.diagnostics.map(({ span, message }) => `${span.file}: ${message}`)).toEqual([
      'App.vue: count cannot be read: the file that declares it is refused',
      'counter.ts: A .ts file that holds state declares refs, computed values, functions and types, for now',
    ])
  })

  it('takes a Pinia store written as a setup store', () => {
    const result = build(
      project({
        'App.vue': `<script setup lang="ts">
import { useCounterStore } from './counter'

const counter = useCounterStore()
</script>

<template>
  <Text :text="'Count: ' + counter.count" />
</template>
`,
        'counter.ts': `import { defineStore } from 'pinia'

export const useCounterStore = defineStore('counter', {
  state: () => ({ count: 0 }),
})
`,
      }),
      'App.vue',
      'swiftui',
    )
    expect(result.diagnostics.map(({ span, message }) => `${span.file}: ${message}`)).toContain(
      "counter.ts: A Pinia store is a setup store that declares refs, computed values and functions, and returns them, as in defineStore('cart', () => { const items = ref([]); return { items } })",
    )
  })
})
