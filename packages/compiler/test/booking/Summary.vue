<script setup lang="ts">
interface Props {
  count: number
  title?: string
  rate?: number
  marks?: string[]
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Total',
  rate: 1,
  marks: () => ['*', '*'],
})
</script>

<template>
  <Text :text="`${title}: ${count * props.rate} ${marks.length}`" />
</template>
