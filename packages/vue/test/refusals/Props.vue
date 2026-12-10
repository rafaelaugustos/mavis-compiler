<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

interface Owner {
  name: string
}

interface Props {
  title: string
  sizes: number[]
  subtitle?: string
  owner: Owner
  owners: Owner[]
  when: Map<string, number>
}

interface Events {
  change: [value: number]
  moved: [number, number]
  picked: [owner: Owner]
  cleared: [reason?: string]
  renamed: string[]
}

const props = defineProps<Props>()
const emit = defineEmits<Events>()

const first = ref(props.title)
const kept = ref<number[]>([])
const total = computed(() => next())

function next(): number {
  emit('change', 1)
  return 1
}

function grow() {
  kept.value.push(1)
  props.sizes.push(2)
  kept.value = props.sizes
}
</script>

<template>
  <Stack>
    <Text :text="`${title} ${total} ${first}`" />
    <Button text="Grow" @click="grow" />
  </Stack>
</template>
