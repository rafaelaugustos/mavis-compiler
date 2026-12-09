<script setup lang="ts">
const props = defineProps<{ label: string; count: number; tags: string[] }>()
const emit = defineEmits<{
  change: [count: number]
  'item-removed': [index: number, label: string]
}>()
</script>

<template>
  <Stack>
    <Text :text="`${label} ${tags.length}`" />
    <Button text="More" @click="emit('change', props.count + 1)" />
    <Button text="Remove" @click="emit('item-removed', count, label)" />
  </Stack>
</template>
