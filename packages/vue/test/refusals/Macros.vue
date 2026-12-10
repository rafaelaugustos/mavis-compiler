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
const second = withDefaults(defineProps<{ title?: string }>(), { ['title']: 'None' })
const { title: heading } = defineProps<{ title: string }>()
defineProps<Named>()
defineProps<Partial<Shared>>()
defineProps<{ 'aria-label': string }>()
defineProps<{ size: number }>()

defineModel()
const [model, modifiers] = defineModel<string>()
const picked = defineModel<string>({ default: 'A' })
defineModel<number>('count', { required: true })
const one = defineModel<number>('count', { required: true })
const other = defineModel<number>('count', { required: true })
const sized = defineModel<number>('size', { required: true })
const total = defineModel<number>('first', { required: true })

defineEmits(['change'])
defineEmits<{ (event: 'change', value: number): void }>()
const { length } = defineEmits<{ change: [] }>()
defineEmits<{ 'update:count': [value: number] }>()
</script>

<template>
  <Text text="Macros" />
</template>
