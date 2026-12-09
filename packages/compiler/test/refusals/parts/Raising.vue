<script setup lang="ts">
import { ref, watch, watchEffect } from 'vue'

const props = defineProps<{ count: number; onChange: string; half: number }>()
const emit = defineEmits<{ change: [count: number] }>()

const twice = ref(0)

function tell() {
  emit('change', twice.value)
}

watch(twice, (value) => {
  emit('change', value)
})
watchEffect(() => {
  emit('change', props.count)
})
watchEffect(() => {
  twice.value = props.count * 2
  tell()
})
</script>

<template>
  <Label :text="`${onChange} ${twice} ${half}`" />
</template>
