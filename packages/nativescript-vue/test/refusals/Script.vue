<script setup lang="ts">
import { computed, ref } from 'vue'
import { format } from './format'

const count = ref(0)
const missing = ref<string | null>(null)
const empty = ref()
const next = ref(count.value + 1)
const doubled = computed(() => count.value * 2)
let plain = 1

function add(amount: number) {
  count.value += amount
}

async function load() {}

function update() {
  if (count.value > 10) return
  count.value = Math.round(count.value)
  count.value %= 2
  plain = 2
}
</script>

<template>
  <Label :text="`Count: ${count}`" />
</template>
