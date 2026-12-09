<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const title = ref('Ledger')
const amounts = ref([10, 25, 5])
const rates = ref([0.5])
const rows = ref([
  [1, 2],
  [3, 4],
])
const isOpen = ref(true)
const visits = ref(0)

const isLong = computed(() => title.value.length > 5)
const entries = computed(() => amounts.value.length + rates.value.length)

watch(isOpen, (value) => {
  if (value) visits.value++
})

function copy() {
  rates.value = amounts.value
}
</script>

<template>
  <Stack v-if="isOpen">
    <Text :text="isLong ? `${title}, in full` : title" />
    <Text :text="`${entries} entries, ${visits} visits`" />
    <Text v-for="amount in amounts" :text="`Amount ${amount}`" />
    <Text v-for="(amount, position) in amounts" :key="amount" :text="`${position}: ${amount}`" />
    <Stack v-for="row in rows" axis="horizontal">
      <Text v-for="cell in row" :key="cell" :text="`${cell}`" />
    </Stack>
    <Button text="Copy" @click="copy" />
    <Button text="Close" @click="isOpen = false" />
  </Stack>
  <Button v-else text="Open" @click="isOpen = true" />
</template>
