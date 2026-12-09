<script setup lang="ts">
import { ref } from 'vue'
import Row from './parts/Row.vue'

const count = ref(0)
const names = ref(['Ana'])
const tags = ref<string[]>([])
</script>

<template>
  <StackLayout>
    <Row label="A" :count="count" :tags="tags" :size="2" />
    <Row label="A" />
    <Row label="A" count="1" :tags="tags" />
    <Row label="A" :label="'B'" :count="count" :tags="tags" />
    <Row label="A" :count="count" :tags="tags" @gone="count++" />
    <Row v-model="count" label="A" :count="count" :tags="tags" />
    <Row label="A" :count="count" :tags="tags"><Label text="Inside" /></Row>
    <Row
      v-for="(count, event) in names"
      :key="count"
      :label="count"
      :count="1"
      :tags="tags"
      @change="tags = [count, `${$event}`]"
    />
    <Row label="A" :count="count" :tags="tags" @change="tags.reverse" />
    <Row label="A" :count="count" :tags="tags" @change="async (next) => { count = next }" />
    <Row label="A" :count="count" :tags="tags" @item-removed="({ toFixed }) => { count = 1 }" />
    <row label="A" :count="count" :tags="tags" @itemRemoved="(index, label) => names.pop()" />
  </StackLayout>
</template>
