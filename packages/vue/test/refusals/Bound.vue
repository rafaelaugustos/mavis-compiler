<script setup lang="ts">
import { computed, ref } from 'vue'

interface Pin {
  label: string
}

const count = defineModel<number>({ required: true })
const tags = defineModel<string[]>('tags', { required: true })
const pin = defineModel<Pin>('pin', { required: true })
const doubled = computed(() => count.value * 2)
const last = ref(0)

function bump() {
  count.value++
  last.value = count.value
}

function step(): number {
  count.value += 1
  return 1
}

function twice() {
  step()
  last.value = doubled.value
}

function tag() {
  tags.value.push('new')
}

function settle(next: number) {
  if (next > 0) {
    count.value = next
    return
  }
  last.value = count.value
}
</script>

<template>
  <Stack>
    <Text :text="`${count} ${doubled} ${last}`" />
    <Button text="Bump" @click="bump" />
    <Button text="Twice" @click="twice" />
    <Button text="Tag" @click="tag" />
    <Button text="Settle" @click="settle(1)" />
    <Button text="Again" @click="count = count + 1; last = count" />
  </Stack>
</template>
