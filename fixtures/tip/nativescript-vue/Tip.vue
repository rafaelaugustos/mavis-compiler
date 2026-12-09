<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'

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
  <StackLayout>
    <TextField v-model="bill" hint="Bill" />
    <StackLayout orientation="horizontal">
      <Button text="10%" @tap="percent = 10" />
      <Button text="15%" @tap="percent = 15" />
      <Button text="20%" @tap="percent = 20" />
    </StackLayout>
    <StackLayout orientation="horizontal">
      <Button text="-" @tap="leave" />
      <Label :text="`${people} people`" />
      <Button text="+" @tap="join" />
    </StackLayout>
    <StackLayout v-if="isValid">
      <Label :text="`Bill as read: ${amount}`" />
      <Label :text="`Tip ${tip.toFixed(2)} at ${percent}%`" />
      <Label :text="`Each pays ${each.toFixed(2)}, or ${Math.ceil(each)} rounded up`" />
      <Label :text="`Off by ${Math.abs(Math.round(each) - each).toFixed(2)} from the nearest whole`" />
    </StackLayout>
    <Label v-else text="Enter the bill" />
  </StackLayout>
</template>
