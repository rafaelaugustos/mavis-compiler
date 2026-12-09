<script setup lang="ts">
import { computed, ref } from 'vue'

interface Todo {
  id: number
  title: string
  done: boolean
}

const todos = ref<Todo[]>([])
const draft = ref('')
const nextId = ref(1)
const hideDone = ref(false)

const remaining = computed(() => todos.value.filter((todo) => !todo.done).length)
const visible = computed(() => todos.value.filter((todo) => !(hideDone.value && todo.done)))

function add() {
  const title = draft.value
  if (title === '') return
  todos.value.push({ id: nextId.value, title, done: false })
  nextId.value++
  draft.value = ''
}

function toggle(todo: Todo) {
  todo.done = !todo.done
}

function remove(todo: Todo) {
  const index = todos.value.indexOf(todo)
  if (index !== -1) todos.value.splice(index, 1)
}

function clearDone() {
  todos.value = todos.value.filter((todo) => !todo.done)
}

function summary(count: number): string {
  if (count === 0) return 'All done'
  return count === 1 ? '1 task left' : `${count} tasks left`
}
</script>

<template>
  <Stack>
    <Input v-model="draft" placeholder="What needs doing?" />
    <Button text="Add" @click="add" />
    <Text :text="summary(remaining)" />
    <Toggle v-model="hideDone" />
    <Stack v-for="todo in visible" :key="todo.id" axis="horizontal">
      <Text :text="todo.title" />
      <Button :text="todo.done ? 'Undo' : 'Done'" @click="toggle(todo)" />
      <Button text="Remove" @click="remove(todo)" />
    </Stack>
    <Button v-show="todos.some((todo) => todo.done)" text="Clear done" @click="clearDone" />
  </Stack>
</template>
