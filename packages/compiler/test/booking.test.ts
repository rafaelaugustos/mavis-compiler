import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { hasSwift, typecheck } from '../../../test/support/swift.js'
import { compile, describeApp, type Target } from '../src/compile.js'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const entry = join(root, 'packages/compiler/test/booking/Booking.vue')

function build(target: Target, files = [entry], platform: 'mobile' | 'desktop' = 'mobile') {
  const { files: generated, diagnostics } = compile({
    root,
    files,
    target,
    platform,
    app: describeApp('Booking'),
  })
  expect(diagnostics).toEqual([])
  return generated
}

function source(files: { path: string; contents: string }[], name: string): string {
  const found = files.find((file) => file.path.endsWith(`/${name}`) || file.path === name)
  if (!found) throw new Error(`${name} was not generated`)
  return found.contents
}

it('gives defaults, models and a reactive object to SwiftUI', { timeout: 120_000 }, () => {
  for (const platform of ['mobile', 'desktop'] as const) {
    const files = build('swiftui', [entry], platform)
    const booking = source(files, 'Booking.swift')
    const counter = source(files, 'Counter.swift')
    const field = source(files, 'NameField.swift')
    const summary = source(files, 'Summary.swift')

    expect(booking).toContain('@Observable')
    expect(booking).toContain('@State private var stay: Stay = Stay(')
    expect(booking).toContain('NameField(name: $stay.guest)')
    expect(booking).toContain('Counter(modelValue: $stay.guests, label: "Guests")')
    expect(booking).toContain('Counter(modelValue: $nights, step: 7)')
    expect(booking).toContain('Summary(count: nights, title: "Nights")')
    expect(counter).toContain('@Binding var modelValue: Int')
    expect(counter).toContain('var step: Int = 1')
    expect(counter).toContain('var label: String = "Count"')
    expect(counter).toContain('.onChange(of: modelValue)')
    expect(field).toContain('@Binding var name: String')
    expect(field).toContain('var hint: String = "Guest name"')
    expect(field).toContain('$name')
    expect(summary).toContain('let count: Int')
    expect(summary).toContain('var rate: Double = 1.0')
    expect(summary).toContain('var marks: [String] = ["*", "*"]')

    if (hasSwift) {
      const dir = mkdtempSync(join(root, '.typewing-booking-'))
      try {
        const paths = files
          .filter((file) => file.path.endsWith('.swift') && !file.path.endsWith('Package.swift'))
          .map((file, index) => {
            const path = join(dir, `${index}-${file.path.split('/').at(-1)}`)
            writeFileSync(path, file.contents)
            return path
          })
        const checked = typecheck(paths, platform)
        expect(checked.status, checked.stderr).toBe(0)
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
  }
})

it('gives defaults, models and a reactive object to Compose', () => {
  const files = build('compose')
  const booking = source(files, 'Booking.kt')
  const counter = source(files, 'Counter.kt')
  const field = source(files, 'NameField.kt')
  const summary = source(files, 'Summary.kt')

  expect(counter).toContain('modelValue: Long,')
  expect(counter).toContain('onModelValueChange: (Long) -> Unit,')
  expect(counter).toContain('step: Long = 1L,')
  expect(counter).toContain('label: String = "Count",')
  expect(counter).toContain('this.onModelValueChange(this.modelValue - this.step)')
  expect(field).toContain('onNameChange: (String) -> Unit,')
  expect(field).toContain('hint: String = "Guest name",')
  expect(summary).toContain('rate: Double = 1.0,')
  expect(summary).toContain('marks: List<String> = listOf<String>("*", "*"),')
  expect(booking).toContain('onModelValueChange = { __twState.stay.guests = it },')
  expect(booking).toContain('onNameChange = { __twState.stay.guest = it },')
  expect(booking).not.toContain('step = 1L')
})

const halving = {
  'Halve.vue': `<script setup lang="ts">
import Step from './Step.vue'
const amount = defineModel<number>({ required: true })
const { by = 2 } = defineProps<{ by?: number }>()
</script>
<template>
  <Column>
    <Button :text="\`\${amount}\`" @click="amount = amount / by" />
    <Step v-model="amount" />
  </Column>
</template>`,
  'Step.vue': `<script setup lang="ts">
const amount = defineModel<number>({ required: true })
</script>
<template><Button text="Step" @click="amount++" /></template>`,
  'Wallet.vue': `<script setup lang="ts">
import { ref } from 'vue'
import Halve from './Halve.vue'
import Step from './Step.vue'
const coins = ref(8)
const count = ref(1)
</script>
<template>
  <Column>
    <Halve v-model="coins" />
    <Step v-model="count" />
  </Column>
</template>`,
}

it('narrows a model and every place it is given together', () => {
  const dir = mkdtempSync(join(root, '.typewing-models-'))
  try {
    for (const [name, contents] of Object.entries(halving)) {
      writeFileSync(join(dir, name), contents)
    }
    const files = compile({ root, files: [join(dir, 'Wallet.vue')], target: 'swiftui' })
    expect(files.diagnostics).toEqual([])
    const wallet = source(files.files, 'Wallet.swift')
    const halve = source(files.files, 'Halve.swift')
    expect(wallet).toContain('@State private var coins: Double = 8.0')
    expect(wallet).toContain('@State private var count: Double = 1.0')
    expect(halve).toContain('@Binding var modelValue: Double')
    expect(halve).toContain('var by: Int = 2')
    expect(halve).toContain('Step(modelValue: $modelValue)')
    expect(source(files.files, 'Step.swift')).toContain('@Binding var modelValue: Double')

    const kotlin = compile({ root, files: [join(dir, 'Wallet.vue')], target: 'compose' })
    expect(kotlin.diagnostics).toEqual([])
    expect(source(kotlin.files, 'Halve.kt')).toContain(
      'onModelValueChange = { __twState.onModelValueChange(it) },',
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
