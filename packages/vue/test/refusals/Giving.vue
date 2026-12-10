<script setup lang="ts">
import { ref } from 'vue'
import Field from './parts/Field.vue'
import Row from './parts/Row.vue'
import type { Lost } from './parts/lost'

const count = ref(0)
const label = ref('')
const tags = ref<string[]>([])

function rename(next: string) {
  label.value = next
}
</script>

<template>
  <Stack>
    <Row label="A" :count="label" :tags="tags" />
    <Row label="A" :count="count" :tags="count" />
    <Row label="A" :count="count" :tags="tags" @change="label = $event" />
    <Row label="A" :count="count" :tags="tags" @change="(next: string) => (label = next)" />
    <Row label="A" :count="count" :tags="tags" @change="rename" />
    <Field v-model="count" v-model:size="label" label="A" />
  </Stack>
</template>
