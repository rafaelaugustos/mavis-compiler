<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useMotion, pressable } from '../motion'
import { excerpts, type Part } from './excerpts'
import { tokens } from './highlight'

const part = defineModel<Part>({ required: true })
const body = ref<HTMLElement>()
const parts = Object.keys(excerpts) as Part[]

const motion = useMotion()
const vPress = pressable(motion)

watch(part, async () => {
  await nextTick()
  const written = [...body.value!.querySelectorAll<HTMLElement>('.code-line')]
  motion().animate(
    written,
    { x: [-14, 0], opacity: [0, 1] },
    { duration: 380, ease: 'easeOut', stagger: 22 },
  )
})
</script>

<template>
  <div class="code-card">
    <div class="code-tabs" role="tablist" aria-label="Part of the screen">
      <button
        v-for="name in parts"
        :key="name"
        v-press="0.94"
        role="tab"
        :aria-selected="part === name"
        :class="{ active: part === name }"
        @click="part = name"
      >
        {{ excerpts[name].label }}
      </button>
    </div>
    <p class="code-note">{{ excerpts[part].note }}</p>
    <div ref="body" class="code-body">
      <p class="code-file"><span class="file-dot vue"></span>Expenses.vue</p>
      <pre><code><span v-for="(line, at) in excerpts[part].source" :key="`s${at}`" class="code-line"><span v-for="(token, index) in tokens(line, 'vue')" :key="index" :class="token.kind">{{ token.text }}</span>{{ '\n' }}</span></code></pre>
      <p class="code-file"><span class="file-dot swift"></span>Expenses.swift</p>
      <pre><code><span v-for="(line, at) in excerpts[part].written" :key="`w${at}`" class="code-line"><span v-for="(token, index) in tokens(line, 'swift')" :key="index" :class="token.kind">{{ token.text }}</span>{{ '\n' }}</span></code></pre>
    </div>
  </div>
</template>
