<script setup lang="ts">
import { ref } from 'vue'
import type { Tag } from './parts/kinds'

const base = ref(1)

const props = withDefaults(
  defineProps<{
    size?: number
    label?: string
    tags?: string[]
    note?: string
    tag?: Tag
    hidden?: boolean
    count?: number
  }>(),
  {
    size: () => base.value,
    label: `Size ${1}`,
    tags: () => {
      return ['a']
    },
    note: String(1),
    tag: () => ({ label: 'New' }),
    count: 1 + 1,
  },
)
</script>

<template>
  <Text text="Defaults" />
</template>
