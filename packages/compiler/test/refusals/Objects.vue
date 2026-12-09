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
  <StackLayout>
    <Label :text="`${title}`" />
    <Label v-for="row in rows" :key="row" text="By object" />
    <Label v-for="row in rows" :key="row.tags" text="By array" />
    <Label v-for="row in rows" :key="row.id + 1" text="By sum" />
    <Label v-for="step in half" :text="`${step}`" />
  </StackLayout>
</template>
