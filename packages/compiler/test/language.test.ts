import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const made: string[] = []

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(root, '.mavis-language-'))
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
    app: { name: 'Tally', identifier: 'com.example.tally' },
  })
}

const text = (result: ReturnType<typeof build>) =>
  result.files.map(({ contents }) => contents).join('\n')

function swiftSources(dir: string, result: ReturnType<typeof build>): string[] {
  const out = join(dir, 'out')
  return result.files
    .filter(({ path }) => path.endsWith('.swift') && path.includes('/Sources/'))
    .map(({ path, contents }) => {
      const written = join(out, path)
      mkdirSync(dirname(written), { recursive: true })
      writeFileSync(written, contents)
      return written
    })
}

const tally = `<script setup lang="ts">
import { computed, ref } from 'vue'
import { fetchJson } from '@rafaelaugusto/mavis-compiler/http'
import { stored } from '@rafaelaugusto/mavis-compiler/storage'

interface Profile {
  name: string
  visits: number
  scores: Record<string, number>
}

const counts = ref<Record<string, number>>(stored('counts', { tea: 2 }))
const names = ref<string[]>(['ana', 'bo', 'cy'])
const loaded = ref('')

function total(): number {
  let sum = 0
  for (const [kind, amount] of Object.entries(counts.value)) sum += amount + kind.length
  return sum
}
const kinds = computed(() => Object.keys(counts.value).join(', '))
const amounts = computed(() => Object.values(counts.value).length)
const last = computed(() => names.value.at(-1) ?? 'nobody')
const hasTea = computed(() => 'tea' in counts.value)

function add(kind: string) {
  counts.value[kind] = (counts.value[kind] ?? 0) + 1
}

function forget(kind: string) {
  delete counts.value[kind]
}

function reset() {
  counts.value = { ...counts.value, tea: 0, ['coffee']: 1 }
}

function summary(): string {
  let lines = ''
  for (const kind in counts.value) {
    lines += kind + ': ' + (counts.value[kind] ?? 0) + '\\n'
  }
  const [first = 'none', second = 'none'] = names.value
  const [hours = '0', minutes = '0'] = loaded.value.split(':')
  return lines + first + second + hours + minutes
}

function trim() {
  names.value.pop()
  names.value.shift()
}

async function profile(): Promise<Profile> {
  return await fetchJson<Profile>('https://example.com/profile')
}

async function visits(): Promise<number> {
  return await fetchJson<number>('https://example.com/visits')
}

async function refresh() {
  const [person, seen] = await Promise.all([profile(), visits()])
  loaded.value = person.name + seen + (person.scores['math'] ?? 0)
  await Promise.all([profile(), visits()])
}
</script>

<template>
  <Column>
    <Text :text="String(total()) + kinds + amounts + last + hasTea + summary()" />
    <Text v-for="(amount, kind) in counts" :key="kind" :text="kind + ': ' + amount" />
    <Button text="Tea" @click="add('tea')" />
    <Button text="Forget" @click="forget('tea')" />
    <Button text="Reset" @click="reset" />
    <Button text="Trim" @click="trim" />
    <Button text="Refresh" @click="refresh" />
  </Column>
</template>
`

const votes = `import { useState } from 'react'
import { Button, Column, Text } from '@rafaelaugusto/mavis-compiler-react/ui'

export default function Votes() {
  const [votes, setVotes] = useState<Record<string, number>>({})
  const [names] = useState<string[]>(['ana', 'bo'])
  const leader = names.at(0) ?? 'nobody'
  function vote(name: string) {
    setVotes({ ...votes, [name]: (votes[name] ?? 0) + 1 })
  }
  function clear() {
    setVotes({})
  }
  return (
    <Column>
      <Text>{leader}</Text>
      {Object.entries(votes).map(([name, count]) => (
        <Text key={name}>{name + ': ' + count}</Text>
      ))}
      {Object.keys(votes).map((name) => (
        <Text key={name}>{name}</Text>
      ))}
      <Button onClick={() => vote('ana')}>Ana</Button>
      <Button onClick={clear}>Clear</Button>
    </Column>
  )
}
`

describe('records, Promise.all and the array methods', () => {
  it('writes them in Swift', () => {
    const result = build(project({ 'Tally.vue': tally }), 'Tally.vue', 'swiftui')
    expect(result.diagnostics).toEqual([])
    const swift = text(result)
    expect(swift).toContain('MvMap<Double>')
    expect(swift).toContain('for kind in counts.keys {')
    expect(swift).toContain('counts[kind] = nil')
    expect(swift).toContain('.mvElement(at: Double(-1))')
    expect(swift).toContain('Task { [self] in')
  })

  it('writes them in Kotlin', () => {
    const result = build(project({ 'Tally.vue': tally }), 'Tally.vue', 'compose')
    expect(result.diagnostics).toEqual([])
    const kotlin = text(result)
    expect(kotlin).toContain('Map<String, Double>')
    expect(kotlin).toContain('.containsKey("tea")')
    expect(kotlin).toContain('kotlinx.coroutines.coroutineScope {')
    expect(kotlin).toContain('.mvElementAt(')
  })

  it.skipIf(!hasSwift)('type-checks in Swift', { timeout: 120_000 }, () => {
    const dir = project({ 'Tally.vue': tally })
    const result = build(dir, 'Tally.vue', 'swiftui')
    expect(typecheck(swiftSources(dir, result)).stderr).toBe('')
  })

  it('writes a record of React state, rendered with Object.entries', () => {
    const swift = build(project({ 'Votes.tsx': votes }), 'Votes.tsx', 'swiftui')
    expect(swift.diagnostics).toEqual([])
    expect(text(swift)).toContain('votes.with(name, ')
    expect(text(swift)).toContain('ForEach(votes.keys, id: \\.self) { name in')
    const kotlin = build(project({ 'Votes.tsx': votes }), 'Votes.tsx', 'compose')
    expect(kotlin.diagnostics).toEqual([])
    expect(text(kotlin)).toContain('mapOf<String, Double>(name to ')
  })

  it.skipIf(!hasSwift)('type-checks the React one in Swift', { timeout: 120_000 }, () => {
    const dir = project({ 'Votes.tsx': votes })
    const result = build(dir, 'Votes.tsx', 'swiftui')
    expect(typecheck(swiftSources(dir, result)).stderr).toBe('')
  })

  it('refuses what JavaScript would turn into undefined or NaN', () => {
    const refused = (body: string) =>
      build(
        project({
          'Odd.vue': `<script setup lang="ts">
import { ref } from 'vue'
const counts = ref<Record<string, number>>({})
const names = ref<string[]>([])
function run(kind: string): number {
${body}
  return 0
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
    expect(refused('  counts.value[kind] += 1')).toEqual([
      'The record may not have the key, which JavaScript turns into NaN: write counts.value[kind] = (counts.value[kind] ?? 0) + …',
    ])
    expect(refused('  const size = Object.entries(counts.value).length')).toEqual([
      'Object.entries goes in a for…of, as in for (const [key, value] of Object.entries(record)), for now',
    ])
    expect(refused('  for (const name in names.value) {}')).toEqual([
      'for…in goes over the keys of a record: go over an array with for…of',
    ])
    expect(refused('  const [first] = names.value')).toEqual([
      'The array may be shorter, so give first a value for then, as in [first = …]',
    ])
    expect(
      refused('  for (const [k, v] of Object.entries(counts.value)) delete counts.value[k]'),
    ).toEqual([
      'A loop over Object.entries cannot change the record it goes over: collect the changes, then make them after the loop',
    ])
  })
})
