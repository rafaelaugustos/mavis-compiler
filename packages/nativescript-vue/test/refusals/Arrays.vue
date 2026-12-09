<script setup lang="ts">
import { computed, ref } from 'vue'

interface Todo {
  title: string
  done: boolean
}

const todos = ref<Todo[]>([])
const sizes = ref([1, 2])
const kept = ref<number[]>([])
const count = ref(0)

const total = computed(() => sizes.value.reduce((sum, size) => sum + size))
const spread = computed(() => sizes.value.reduce((sum, size, at) => sum + size * at, 0))
const copied = computed(() => sizes.value.reduce((all, size) => [...all, size], kept.value))
const rest = computed(() => sizes.value.slice(1))
const fresh = computed(() => sizes.value.map((size) => size + bump()))

function bump(): number {
  count.value++
  return count.value
}

function isOpen(todo: Todo) {
  return !todo.done
}

function run(amount: number) {
  const open = todos.value.filter(isOpen)
  const long = todos.value.filter((todo) => {
    const title = todo.title
    return title.length > 3
  })
  const titled = todos.value.filter((todo) => todo.title)
  const first = sizes.value.indexOf(1, 1)
  const gone = sizes.value.splice(0, 1)
  sizes.value.splice(0)
  sizes.value.splice(0, 1, 5)
  sizes.value.pop()
  sizes.value.push(...kept.value)
  amount = 2
}

function variables() {
  var old = 1
  let later: number
  const [head] = sizes.value
  const { length } = sizes.value
  const none = null
}

function share() {
  const same = sizes.value
  const made = sizes.value.filter((size) => size > 1)
  kept.value = made
  made.push(3)
  const copy = [...sizes.value]
  kept.value = copy
}
</script>

<template>
  <StackLayout>
    <Label :text="`${total} ${fresh.length} ${bump()}`" />
    <Label v-for="size in sizes.filter((size) => size > bump())" :text="`${size}`" />
    <Label v-if="sizes?.includes(2)" text="Two" />
    <Button text="Run" @tap="run(1)" />
  </StackLayout>
</template>
