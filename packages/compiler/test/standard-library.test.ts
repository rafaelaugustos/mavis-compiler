import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const made: string[] = []

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(root, '.mavis-standard-'))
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
    app: { name: 'Ledger', identifier: 'com.example.ledger' },
  })
}

const text = (result: ReturnType<typeof build>) =>
  result.files.map(({ contents }) => contents).join('\n')

const ledger = `<script setup lang="ts">
import { computed, ref } from 'vue'

const amounts = ref<number[]>([12.5, 1000, 3])
const names = ref(['ana', 'bo', 'cy'])
const typed = ref(' 42.5kg ')
const total = computed(() => amounts.value.reduce((sum, amount) => sum + amount, 0))
const price = computed(() =>
  total.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
)
const share = computed(() => new Intl.NumberFormat('en-US', { style: 'percent' }).format(0.25))
const plain = computed(() => total.value.toLocaleString())
const listed = computed(() => names.value.join(', '))
const numbers = computed(() => amounts.value.join())
const code = computed(() => String(7).padStart(3, '0') + 'x'.padEnd(3))
const greeting = computed(() => 'Hi NAME, NAME'.replace('NAME', 'Ana').replaceAll('NAME', '[$&]'))
const weight = computed(() => parseFloat(typed.value) + parseInt('0x1F') + Number.parseInt('08', 10))

function firstLarge(limit: number): number {
  const list = amounts.value
  let found = -1
  for (let i = 0; i < list.length; i++) {
    if ((list[i] ?? 0) <= limit) continue
    found = i
    break
  }
  return found
}

function countDown(from: number): number {
  let left = from
  let steps = 0
  while (left > 0) {
    left -= 3
    steps++
    if (steps > 100) break
  }
  do {
    steps--
  } while (steps > 10)
  for (const name of names.value) {
    if (name.length < 3) continue
    steps += 1
  }
  return steps
}
</script>

<template>
  <Column>
    <Text :text="price" />
    <Text :text="share" />
    <Text :text="plain" />
    <Text :text="listed + numbers + code + greeting" />
    <Text :text="String(weight + firstLarge(5) + countDown(10))" />
  </Column>
</template>
`

describe('the standard library of a component', () => {
  it('writes loops that break and continue, and text and number functions, in Swift', () => {
    const result = build(project({ 'Ledger.vue': ledger }), 'Ledger.vue', 'swiftui')
    expect(result.diagnostics).toEqual([])
    const swift = text(result)
    expect(swift).toContain('defer {')
    expect(swift).toContain('repeat {')
    expect(swift).toContain('continue')
    expect(swift).toContain('.formatted(.currency(code: "BRL").locale(Locale(identifier: "pt-BR"))')
    expect(swift).toContain('.joined(separator: ", ")')
    expect(swift).toContain('mvReplace(')
    expect(swift).toContain('Double(parsingPrefix: ')
  })

  it('writes them in Kotlin', () => {
    const result = build(project({ 'Ledger.vue': ledger }), 'Ledger.vue', 'compose')
    expect(result.diagnostics).toEqual([])
    const kotlin = text(result)
    expect(kotlin).toContain('var __mvStepped = false')
    expect(kotlin).toContain('do {')
    expect(kotlin).toContain('mvFormat(')
    expect(kotlin).toContain('.joinToString(", ")')
    expect(kotlin).toContain('mvParseInt(')
  })

  it.skipIf(!hasSwift)('type-checks in Swift', { timeout: 120_000 }, () => {
    const dir = project({ 'Ledger.vue': ledger })
    const result = build(dir, 'Ledger.vue', 'swiftui')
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

  it('refuses what it cannot write the same way on every platform', () => {
    const refused = (body: string) =>
      build(
        project({
          'Odd.vue': `<script setup lang="ts">
function run(text: string, values: number[]) {
${body}
}
</script>

<template>
  <Column />
</template>
`,
        }),
        'Odd.vue',
        'swiftui',
      ).diagnostics.map(({ message }) => message)
    expect(refused('  return parseInt(text, 16)')).toEqual([
      'parseInt reads a string in base 10, written as parseInt(text) or parseInt(text, 10), for now',
    ])
    expect(
      refused(`  return (values[0] ?? 0).toLocaleString('pt-BR', { style: 'currency' })`),
    ).toEqual(['A currency needs its code, as in BRL'])
    expect(
      refused(
        `  return (1).toLocaleString('en', { style: 'currency', currency: 'JPY', minimumFractionDigits: 1 })`,
      ),
    ).toEqual(['A currency takes the least and the most digits together, or its own'])
    expect(refused('  outer: for (const v of values) { if (v) break outer }')).toEqual([
      'A label is not supported yet',
    ])
  })
})
