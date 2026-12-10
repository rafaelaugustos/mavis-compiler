<script setup lang="ts">
const {
  size = 12,
  step = size,
  label = 'A' + 'B',
  title,
  tags = [title],
  count,
} = defineProps<{
  size?: number
  step?: number
  label?: string
  title: string
  tags?: string[]
  count?: number
}>()
</script>

<template>
  <Text text="Destructured" />
</template>
