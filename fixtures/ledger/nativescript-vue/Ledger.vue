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
  <StackLayout v-if="isOpen">
    <Label :text="isLong ? `${title}, in full` : title" />
    <Label :text="`${entries} entries, ${visits} visits`" />
    <Label v-for="amount in amounts" :text="`Amount ${amount}`" />
    <Label v-for="(amount, position) in amounts" :key="amount" :text="`${position}: ${amount}`" />
    <StackLayout v-for="row in rows" orientation="horizontal">
      <Label v-for="cell in row" :key="cell" :text="`${cell}`" />
    </StackLayout>
    <Button text="Copy" @tap="copy" />
    <Button text="Close" @tap="isOpen = false" />
  </StackLayout>
  <Button v-else text="Open" @tap="isOpen = true" />
</template>
