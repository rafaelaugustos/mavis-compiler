<script setup lang="ts">
import { computed, ref } from 'vue'

interface Item {
  name: string
  price: number
  quantity: number
}

const catalog = ref(['Tea', 'Milk', 'Bread'])
const items = ref<Item[]>([])
const coupons = ref<string[]>([])
const code = ref('')

const lines = computed(() =>
  items.value.map((item, index) => `${index + 1}. ${item.quantity} x ${item.name}`),
)
const isEmpty = computed(() => items.value.every((item) => item.quantity === 0))
const total = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0))
const pieces = computed(() => items.value.reduce((count, item) => count + item.quantity, 0))

function add(name: string) {
  const at = items.value.findIndex((item) => item.name === name)
  if (at === -1) {
    items.value = [...items.value, { name, price: name.length, quantity: 1 }]
    return
  }
  const found = items.value.filter((item) => item.name === name)
  increase(found)
}

function increase(found: Item[]) {
  items.value = items.value.map(
    (item): Item => ({
      name: item.name,
      price: item.price,
      quantity: found.includes(item) ? item.quantity + 1 : item.quantity,
    }),
  )
}

function dropFirst() {
  items.value.splice(0, 1)
}

function units(): number {
  let count = 0
  const doubled = items.value.filter((item) => item.quantity > 1).length
  count += items.value.length
  if (doubled > 0) count = count + doubled
  return count
}

function redeem() {
  const entered = code.value
  if (entered === '' || coupons.value.includes(entered)) return
  let next = [...coupons.value, entered]
  if (next.length > 2) next = [entered]
  coupons.value = next
  code.value = ''
}
</script>

<template>
  <Stack>
    <Stack axis="horizontal">
      <Button v-for="name in catalog" :key="name" :text="name" @click="add(name)" />
    </Stack>
    <Text v-if="isEmpty" text="Nothing yet" />
    <template v-else>
      <Text v-for="line in lines" :key="line" :text="line" />
      <Text :text="`${units()} units`" />
      <Text :text="`${pieces} pieces for ${total}`" />
      <Button text="Drop the first" @click="dropFirst" />
    </template>
    <Input v-model="code" placeholder="Coupon" />
    <Button text="Redeem" @click="redeem" />
    <Text :text="`${coupons.length} coupons, ${coupons.indexOf('TEN') + 1}`" />
  </Stack>
</template>
