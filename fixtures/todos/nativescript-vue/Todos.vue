<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'

interface Todo {
  id: number
  title: string
  done: boolean
}

const todos = ref<Todo[]>([])
const draft = ref('')
const nextId = ref(1)
const finished = ref(0)
const hideDone = ref(false)

const remaining = computed(() => todos.value.length - finished.value)

function add() {
  if (draft.value === '') return
  todos.value.push({ id: nextId.value, title: draft.value, done: false })
  nextId.value++
  draft.value = ''
}

function toggle(todo: Todo) {
  todo.done = !todo.done
  finished.value += todo.done ? 1 : -1
}

function summary(count: number): string {
  if (count === 0) return 'All done'
  return count === 1 ? '1 task left' : `${count} tasks left`
}
</script>

<template>
  <StackLayout>
    <TextField v-model="draft" hint="What needs doing?" />
    <Button text="Add" @tap="add" />
    <Label :text="summary(remaining)" />
    <Switch v-model="hideDone" />
    <StackLayout
      v-for="todo in todos"
      :key="todo.id"
      v-show="!(hideDone && todo.done)"
      orientation="horizontal"
    >
      <Label :text="todo.title" />
      <Button :text="todo.done ? 'Undo' : 'Done'" @tap="toggle(todo)" />
    </StackLayout>
  </StackLayout>
</template>
