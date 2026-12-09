<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useMotion, pressable } from '../motion'
import CodePane from './CodePane.vue'
import {
  filenames,
  languages,
  note,
  parts,
  source,
  targets,
  written,
  type Language,
  type Part,
  type Target,
} from './excerpts'

const part = defineModel<Part>({ required: true })
const language = ref<Language>('vue')
const target = ref<Target>('swift')
const body = ref<HTMLElement>()
const motion = useMotion()
const vPress = pressable(motion)

watch([part, language, target], async () => {
  await nextTick()
  if (!body.value) return
  motion().animate(
    [...body.value.querySelectorAll<HTMLElement>('.code-line')],
    { x: [-7, 0], opacity: [0.5, 1] },
    { duration: 180, ease: 'easeOut', stagger: 8 },
  )
})
</script>

<template>
  <div class="code-card">
    <div class="code-tabs" role="group" aria-label="Part of the screen">
      <button
        v-for="(label, name) in parts"
        :key="name"
        v-press="0.94"
        type="button"
        :aria-pressed="part === name"
        @click="part = name"
      >
        {{ label }}
      </button>
    </div>
    <p class="code-note">{{ note(part, language) }}</p>
    <div ref="body" class="code-body">
      <CodePane :file="filenames[language]" :syntax="language" :excerpt="source[language][part]">
        <div class="code-switch" role="group" aria-label="Source language">
          <button
            v-for="(label, name) in languages"
            :key="name"
            type="button"
            :aria-pressed="language === name"
            @click="language = name"
          >
            {{ label }}
          </button>
        </div>
      </CodePane>
      <CodePane
        :file="filenames[target]"
        :syntax="target"
        :excerpt="written[language][target][part]"
      >
        <div class="code-switch" role="group" aria-label="Generated target">
          <button
            v-for="(label, name) in targets"
            :key="name"
            type="button"
            :aria-pressed="target === name"
            @click="target = name"
          >
            {{ label }}
          </button>
        </div>
      </CodePane>
    </div>
  </div>
</template>
