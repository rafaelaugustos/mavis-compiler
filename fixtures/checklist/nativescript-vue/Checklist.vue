<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'
import ChecklistItem from './ChecklistItem.vue'
import ChecklistSummary from './ChecklistSummary.vue'

interface Item {
  id: number
  title: string
  done: boolean
}

const items = ref<Item[]>([
  { id: 1, title: 'Passport', done: false },
  { id: 2, title: 'Tickets', done: true },
])
const draft = ref('')
const nextId = ref(3)
const renames = ref(0)

const titles = computed(() => items.value.map((item) => item.title))
const left = computed(() => items.value.filter((item) => !item.done).length)

function add() {
  if (draft.value === '') return
  items.value.push({ id: nextId.value, title: draft.value, done: false })
  nextId.value++
  draft.value = ''
}

function rename(item: Item, title: string) {
  item.title = title
  renames.value++
}

function remove(item: Item) {
  const at = items.value.indexOf(item)
  if (at !== -1) items.value.splice(at, 1)
}

function clear() {
  items.value = []
}
</script>

<template>
  <StackLayout>
    <ChecklistSummary
      title="Packing"
      :titles="titles"
      :left="left"
      :total="items.length"
      :renames="renames"
      @clear="clear"
    />
    <ChecklistItem
      v-for="(item, index) in items"
      :key="item.id"
      :position="index + 1"
      :title="item.title"
      :done="item.done"
      @toggle="item.done = $event"
      @rename="(title) => rename(item, title)"
      @remove="remove(item)"
    />
    <TextField v-model="draft" hint="Add an item" />
    <Button text="Add" @tap="add" />
  </StackLayout>
</template>
