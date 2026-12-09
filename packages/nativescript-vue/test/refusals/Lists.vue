<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
const pairs = ref<[string, number][]>([])
const count = ref(3)
const title = ref('abc')

function grow() {
  names.value.push('Bia', 'Caio')
  names.value = [...names.value, 'Davi']
  names.value.pop()
}
</script>

<template>
  <StackLayout>
    <Label v-for="row in count" :text="`Row ${row}`" />
    <Label v-for="letter in title" text="Letter" />
    <Label v-for="name in names" :text="names[0]" />
    <Button text="Grow" @tap="grow" />
  </StackLayout>
</template>
