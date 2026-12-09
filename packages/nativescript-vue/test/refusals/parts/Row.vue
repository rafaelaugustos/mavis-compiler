<script setup lang="ts">
const props = defineProps<{ label: string; count: number; tags: string[] }>()
const emit = defineEmits<{
  change: [count: number]
  'item-removed': [index: number, label: string]
}>()
</script>

<template>
  <StackLayout>
    <Label :text="`${label} ${tags.length}`" />
    <Button text="More" @tap="emit('change', props.count + 1)" />
    <Button text="Remove" @tap="emit('item-removed', count, label)" />
  </StackLayout>
</template>
