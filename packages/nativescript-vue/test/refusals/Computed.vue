<script setup lang="ts">
import { computed, ref } from 'vue'

const count = ref(0)
const doubled = computed(() => count.value * 2)
const start = ref(doubled.value)
const next = computed(() => {
  const value = count.value + 1
  return value
})
const writable = computed({
  get: () => count.value,
  set: (value: number) => {
    count.value = value
  },
})
</script>

<template>
  <Label :text="`${doubled} ${start} ${next} ${writable}`" />
</template>
