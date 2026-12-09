<script setup lang="ts">
import { computed, ref } from 'vue'

const bill = ref('')
const percent = ref(15)
const people = ref(2)

const amount = computed(() => Number(bill.value))
const isValid = computed(() => bill.value.trim() !== '' && !isNaN(amount.value) && amount.value > 0)
const tip = computed(() => (amount.value * percent.value) / 100)
const each = computed(() => (amount.value + tip.value) / people.value)

function join() {
  people.value++
}

function leave() {
  if (people.value > 1) people.value--
}
</script>

<template>
  <Stack>
    <Input v-model="bill" placeholder="Bill" />
    <Stack axis="horizontal">
      <Button text="10%" @click="percent = 10" />
      <Button text="15%" @click="percent = 15" />
      <Button text="20%" @click="percent = 20" />
    </Stack>
    <Stack axis="horizontal">
      <Button text="-" @click="leave" />
      <Text :text="`${people} people`" />
      <Button text="+" @click="join" />
    </Stack>
    <Stack v-if="isValid">
      <Text :text="`Bill as read: ${amount}`" />
      <Text :text="`Tip ${tip.toFixed(2)} at ${percent}%`" />
      <Text :text="`Each pays ${each.toFixed(2)}, or ${Math.ceil(each)} rounded up`" />
      <Text :text="`Off by ${Math.abs(Math.round(each) - each).toFixed(2)} from the nearest whole`" />
    </Stack>
    <Text v-else text="Enter the bill" />
  </Stack>
</template>
