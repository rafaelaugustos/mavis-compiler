<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'

interface Person {
  name: string
}

const count = ref(0)
const total = ref(0)
const log = ref<number[]>([])
const person = ref<Person>({ name: 'Ana' })
const doubled = computed(() => count.value * 2)

function rename(who: Person) {
  who.name = 'Bia'
}

watchEffect(() => {
  count.value++
})
watchEffect(() => {
  total.value = doubled.value
  count.value = 1
})
watchEffect(() => {
  log.value.push(total.value)
})
watchEffect(() => {
  total.value = 0
})
watchEffect(() => {
  rename(person.value)
})
watch([count, total], ([value], [previous]) => {
  log.value = [value, previous]
})
</script>

<template>
  <Label :text="`${count} ${total}`" />
</template>
