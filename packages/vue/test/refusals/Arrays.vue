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
const rest = computed(() => sizes.value.join(', '))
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
  const last = sizes.value.pop()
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

function loops(todo: Todo) {
  for (const size of sizes.value) sizes.value.push(size)
  for (const size of kept.value) {
    if (size > 1) break
  }
  for (const letter of todo.title) count.value++
  const big = sizes.value.find((size) => size > 1)
  const ordered = sizes.value.toSorted()
  const same = sizes.value.sort((a, b) => a - b)
  const { title = 'None' } = todo
}
</script>

<template>
  <Stack>
    <Text :text="`${total} ${fresh.length} ${bump()}`" />
    <Text v-for="size in sizes.filter((size) => size > bump())" :text="`${size}`" />
    <Text v-if="sizes?.includes(2)" text="Two" />
    <Button text="Run" @click="run(1)" />
  </Stack>
</template>
