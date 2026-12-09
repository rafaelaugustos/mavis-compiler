<script setup lang="ts">
import { ref } from 'vue'

interface Person {
  name: string
}

const names = ref(['Ana'])
const pairs = ref<[string, number][]>([])
const person = ref<Person>({ name: 'Ana' })
const title = ref('abc')

function grow() {
  names.value.push('Bia', 'Caio')
  names.value = [...names.value, 'Davi']
  names.value.pop()
}

function fill(list: string[]) {
  list.push('Eva')
}
</script>

<template>
  <StackLayout>
    <Label v-for="value in person" :text="value" />
    <Label v-for="letter in title" text="Letter" />
    <Label v-for="name in names" :text="names[0]" />
    <Button text="Grow" @tap="grow" />
  </StackLayout>
</template>
