<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMotion } from '../motion'
import { tokens, type Syntax } from './highlight'

const props = defineProps<{ file: string; syntax: Syntax; excerpt: string }>()
const code = ref<HTMLPreElement>()
const motion = useMotion()
watch(
  [() => props.syntax, () => props.excerpt],
  () => {
    const panel = code.value
    if (!panel) return
    panel.scrollTo(0, 0)
    motion().animate(
      [...panel.querySelectorAll<HTMLElement>('.code-line')],
      { x: [-7, 0], opacity: [0.5, 1] },
      { duration: 180, ease: 'easeOut', stagger: 8 },
    )
  },
  { flush: 'post' },
)
</script>

<template>
  <section class="code-pane" :aria-label="file">
    <header class="code-pane-head">
      <p class="code-file"><span class="file-dot" :class="syntax"></span>{{ file }}</p>
      <slot />
    </header>
    <pre
      ref="code"
      tabindex="0"
      :aria-label="file"
    ><code><span v-for="(line, at) in excerpt.split('\n')" :key="at" class="code-line"><span v-for="(token, index) in tokens(line, syntax)" :key="index" :class="token.kind">{{ token.text }}</span>{{ '\n' }}</span></code></pre>
  </section>
</template>
