<script setup lang="ts">
import { tokens, type Syntax } from './highlight'

defineProps<{ file: string; syntax: Syntax; excerpt: string }>()
</script>

<template>
  <section class="code-pane" :aria-label="file">
    <header class="code-pane-head">
      <p class="code-file"><span class="file-dot" :class="syntax"></span>{{ file }}</p>
      <slot />
    </header>
    <pre
      tabindex="0"
      :aria-label="file"
    ><code><span v-for="(line, at) in excerpt.split('\n')" :key="at" class="code-line"><span v-for="(token, index) in tokens(line, syntax)" :key="index" :class="token.kind">{{ token.text }}</span>{{ '\n' }}</span></code></pre>
  </section>
</template>
