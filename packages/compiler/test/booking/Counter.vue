<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const count = defineModel<number>({ required: true })
const { step = 1, label = 'Count' } = defineProps<{ step?: number; label?: string }>()

const changes = ref(0)
const shown = computed(() => `${label}: ${count.value}`)

watch(count, () => {
  changes.value++
})

function decrement() {
  if (count.value - step >= 0) count.value -= step
}
</script>

<template>
  <Row spacing="8">
    <Button text="-" @click="decrement" />
    <Text :text="shown" />
    <Button text="+" @click="count += step" />
    <Text :text="`${changes} changes`" />
  </Row>
</template>
