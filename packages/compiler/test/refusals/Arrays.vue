<script setup lang="ts">
import { ref, watchEffect } from 'vue'

interface Todo {
  title: string
  done: boolean
}

const prices = ref([9.5])
const half = ref(0.5)
const found = ref(false)
const todos = ref<Todo[]>([])
const picked = ref<Todo>({ title: '', done: false })
const label = ref('')

function drop() {
  prices.value.splice(half.value, 1)
  found.value = prices.value.includes(half.value)
}

function current(): Todo {
  return picked.value
}

watchEffect(() => {
  label.value = current().title
})
watchEffect(() => {
  found.value = todos.value.some((todo) => todo.done)
  picked.value.done = true
})
</script>

<template>
  <Button text="Drop" @click="drop" />
</template>
