<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'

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
  <StackLayout>
    <TextField v-model="query" hint="Search or add" />
    <Label :text="`${found.length} of ${people.length}, ${first} under A`" />
    <Label v-if="query.endsWith(' ')" text="The space at the end is ignored" />
    <Label v-for="name in found" :key="name" :text="name.includes('ana') ? name.toUpperCase() : name" />
    <Button text="Add" @tap="add" />
  </StackLayout>
</template>
