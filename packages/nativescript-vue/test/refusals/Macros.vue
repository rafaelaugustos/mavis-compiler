<script setup lang="ts">
import { ref } from 'vue'

interface Shared {
  title: string
}

interface Named extends Shared {
  size: number
}

const size = ref(0)

const first = defineProps(['title'])
const second = withDefaults(defineProps<{ title?: string }>(), { title: 'None' })
const { title } = defineProps<{ title: string }>()
defineProps<Named>()
defineProps<Partial<Shared>>()
defineProps<{ 'aria-label': string }>()
defineProps<{ size: number }>()

defineEmits(['change'])
defineEmits<{ (event: 'change', value: number): void }>()
const { length } = defineEmits<{ change: [] }>()
</script>

<template>
  <Label text="Macros" />
</template>
