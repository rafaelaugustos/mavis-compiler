<script setup lang="ts">
const text = defineModel<string>({ required: true })
const size = defineModel<number>('size', { required: true })
const { hint = 'Text' } = defineProps<{ hint?: string; label: string }>()
</script>

<template>
  <Stack>
    <Input v-model="text" :placeholder="hint" />
    <Text :text="`${size}`" />
  </Stack>
</template>
