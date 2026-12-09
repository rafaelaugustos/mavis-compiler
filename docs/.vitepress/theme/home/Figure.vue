<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMotion } from '../motion'

const props = defineProps<{ value: string }>()

/** What it shows when it is mounted. From then on the digits are Jolt's to roll, and not Vue's. */
const first = props.value
const figure = ref<HTMLElement>()
const motion = useMotion()

watch(
  () => props.value,
  (value) => motion().rollTo(figure.value!, value),
)
</script>

<template>
  <b ref="figure" class="figure">{{ first }}</b>
</template>
