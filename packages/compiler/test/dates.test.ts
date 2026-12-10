import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const made: string[] = []

function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(root, '.mavis-dates-'))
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
    app: { name: 'Agenda', identifier: 'com.example.agenda' },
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

const agenda = `<script setup lang="ts">
import { computed, ref } from 'vue'
import { fetchJson } from '@rafaelaugusto/mavis-compiler/http'
import { stored } from '@rafaelaugusto/mavis-compiler/storage'

interface Meeting {
  title: string
  at: Date
}

const today = ref(new Date())
const due = ref(stored('due', new Date('2024-01-15')))
const meetings = ref<Meeting[]>([])

const label = computed(() =>
  today.value.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }),
)
const short = computed(() => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(due.value))
const late = computed(() => today.value > due.value)
const days = computed(() => Math.floor((due.value.getTime() - today.value.getTime()) / 86400000))

function nextWeek() {
  const next = new Date(today.value)
  next.setDate(next.getDate() + 7)
  next.setHours(0, 0, 0, 0)
  due.value = next
}

function summary(): string {
  const start = new Date(2024, 0, 31)
  const iso = start.toISOString()
  const year = start.getFullYear() + start.getUTCMonth() + start.getDay()
  const now = Date.now() - Date.UTC(2024, 0, 1)
  return iso + year + now + start.toLocaleTimeString()
}

async function load() {
  meetings.value = await fetchJson<Meeting[]>('https://example.com/meetings')
  const first = meetings.value.at(0)
  if (first) due.value = new Date(first.at)
}
</script>

<template>
  <Column>
    <Text :text="label + short + String(late) + String(days) + summary()" />
    <Text v-for="meeting in meetings" :key="meeting.title" :text="meeting.at.toLocaleString()" />
    <Button text="Next week" @click="nextWeek" />
    <Button text="Load" @click="load" />
  </Column>
</template>
`

const planner = `import { useState } from 'react'
import { Button, Column, Text } from '@rafaelaugusto/mavis-compiler-react/ui'

export default function Planner() {
  const [day, setDay] = useState(new Date('2024-01-15T09:00'))
  function tomorrow() {
    setDay(new Date(day.getTime() + 86400000))
  }
  return (
    <Column>
      <Text>{day.toLocaleDateString()}</Text>
      <Button onClick={tomorrow}>Tomorrow</Button>
    </Column>
  )
}
`

describe('dates', () => {
  it('writes them in Swift', () => {
    const result = build(project({ 'Agenda.vue': agenda }), 'Agenda.vue', 'swiftui')
    expect(result.diagnostics).toEqual([])
    const swift = text(result)
    expect(swift).toContain('@State private var today: MvDate = MvDate.now()')
    expect(swift).toContain('skeleton: "MMMMEEEEd"')
    expect(swift).toContain('.with(.day, ')
    expect(swift).toContain('today.time > due.time')
    expect(swift).toContain('struct MvDate')
  })

  it('writes them in Kotlin', () => {
    const result = build(project({ 'Agenda.vue': agenda }), 'Agenda.vue', 'compose')
    expect(result.diagnostics).toEqual([])
    const kotlin = text(result)
    expect(kotlin).toContain('MvDate.now()')
    expect(kotlin).toContain('MvCodecs.date')
    expect(kotlin).toContain('.with(MvDate.Part.DAY, ')
    expect(kotlin).toContain('class MvDate(')
  })

  it.skipIf(!hasSwift)('type-checks in Swift', { timeout: 120_000 }, () => {
    const dir = project({ 'Agenda.vue': agenda })
    const result = build(dir, 'Agenda.vue', 'swiftui')
    expect(typecheck(swiftSources(dir, result)).stderr).toBe('')
  })

  it.skipIf(!hasSwift)('type-checks the React one in Swift', { timeout: 120_000 }, () => {
    const dir = project({ 'Planner.tsx': planner })
    const result = build(dir, 'Planner.tsx', 'swiftui')
    expect(result.diagnostics).toEqual([])
    expect(typecheck(swiftSources(dir, result)).stderr).toBe('')
  })

  it('refuses what each engine writes its own way, and a date that would be shared', () => {
    const refused = (body: string) =>
      build(
        project({
          'Odd.vue': `<script setup lang="ts">
import { ref } from 'vue'
const due = ref(new Date())
function run(other: Date): string {
${body}
  return ''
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
    expect(refused('  const same = due.value === other')).toEqual([
      '=== asks whether both are one Date object: compare their times, as in a.getTime() === b.getTime()',
    ])
    expect(refused('  const written = `${due.value}`')).toEqual([
      'A date is written as each JavaScript engine writes it: use toISOString or toLocaleDateString',
    ])
    expect(refused('  const written = due.value.toString()')).toEqual([
      'toString writes the date as each JavaScript engine does: use toISOString or toLocaleDateString',
    ])
    expect(
      refused("  const written = due.value.toLocaleDateString('en', { timeStyle: 'short' })"),
    ).toEqual(['toLocaleDateString takes no timeStyle'])
    expect(
      refused('  const held = due.value\n  held.setDate(1)\n  return held.toISOString()'),
    ).toEqual([
      'A date that is already held somewhere else would be shared by both, which is not supported yet: write a new one, as in new Date(date)',
    ])
  })
})
