<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
const start = ref(twice(2))

function twice(value: number) {
  return value * 2
}

function add(amount: number, times = 1) {
  count.value += amount * times
}

function sum(...values: number[]) {
  count.value = values.length
}

function pick<T>(value: T) {
  return value
}

function first(values: number[]) {
  return values[0]
}

function maybe(value: number) {
  if (value > 0) return value
}

function reset() {
  count.value = 0
}

function run() {
  count.value = twice(count.value)
  twice(...[1])
  const kept = twice(1)
}

const act = () => {
  return count.value
}
</script>

<template>
  <Stack>
    <Button text="Twice" @click="twice" />
    <Button text="Reset" @click="reset" />
    <Text :text="`${reset()}`" />
    <Button text="Event" @click="(event: unknown) => count++" />
    <Button text="Later" @click="async () => reset()" />
  </Stack>
</template>
