<script setup lang="ts">
import { ref } from 'vue'

interface Text {
  value: string
}

interface Row {
  id: number
  tags: string[]
}

const title = ref<Text>({ value: 'Rows' })
const rows = ref<Row[]>([])
const half = ref(1.5)
</script>

<template>
  <Stack>
    <Text :text="`${title}`" />
    <Text v-for="row in rows" :key="row" text="By object" />
    <Text v-for="row in rows" :key="row.tags" text="By array" />
    <Text v-for="row in rows" :key="row.id + 1" text="By sum" />
    <Text v-for="step in half" :text="`${step}`" />
  </Stack>
</template>
