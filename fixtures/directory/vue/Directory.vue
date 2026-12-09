<script setup lang="ts">
import { computed, ref } from 'vue'

const query = ref('')
const people = ref(['Ana Lima', 'Bruno Reis', 'Carla Nunes', 'ana paula'])

const wanted = computed(() => query.value.trim().toLowerCase())
const found = computed(() => people.value.filter((name) => name.toLowerCase().includes(wanted.value)))
const first = computed(() => found.value.filter((name) => name.startsWith('A')).length)

function add() {
  const name = query.value.trim()
  if (name === '' || people.value.includes(name)) return
  people.value.push(name)
  query.value = ''
}
</script>

<template>
  <Stack>
    <Input v-model="query" placeholder="Search or add" />
    <Text :text="`${found.length} of ${people.length}, ${first} under A`" />
    <Text v-if="query.endsWith(' ')" text="The space at the end is ignored" />
    <Text v-for="name in found" :key="name" :text="name.includes('ana') ? name.toUpperCase() : name" />
    <Button text="Add" @click="add" />
  </Stack>
</template>
