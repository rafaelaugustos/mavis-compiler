<script setup lang="ts">
import { computed, ref } from 'vue'

const name = ref('Ana')
const size = ref(1.5)
const digits = ref(2)

const padded = computed(() => name.value.padStart(4))
const parts = computed(() => name.value.split(' '))
const from = computed(() => name.value.includes('a', 1))
const written = computed(() => size.value.toFixed(digits.value))
const precise = computed(() => size.value.toPrecision(2))
const float = computed(() => parseFloat(name.value))
const flag = computed(() => Number(name.value === ''))
const most = computed(() => Math.max(size.value, 1))
const listed = computed(() => [size.value].join(', '))
</script>

<template>
  <StackLayout>
    <Label :text="name.replace('a', 'o')" />
    <Label :text="size.toLocaleString()" />
    <Label :text="`${name.at(0)}`" />
  </StackLayout>
</template>
