<script setup lang="ts">
import { ref, watch, watchEffect } from 'vue'

const count = ref(0)
const total = ref(0)
const names = ref(['Ana'])

watch([count, total], () => {})
watch(names, () => {})
watch(count, async () => {})
watch(count, (value, previous, onCleanup) => {})
watch(count, () => {}, { deep: true })
watch(
  count,
  (value, previous) => {
    total.value = value
  },
  { immediate: true },
)
watchEffect(() => {
  total.value = count.value
})
const stop = watch(count, () => {})
</script>

<template>
  <Label :text="`${count} ${total}`" />
</template>
