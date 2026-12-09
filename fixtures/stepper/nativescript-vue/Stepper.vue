<script setup lang="ts">
import { computed, ref } from 'vue'

const quantity = ref(1)
const limit = ref(5)
const isLocked = ref(false)

const remaining = computed(() => limit.value - quantity.value)
const isFull = computed(() => remaining.value === 0)
const canRemove = computed(() => quantity.value > 1 && !isLocked.value)

function add() {
  if (!isLocked.value && !isFull.value) {
    quantity.value++
  }
}

function remove() {
  if (canRemove.value) quantity.value--
}

function toggle() {
  isLocked.value = !isLocked.value
}
</script>

<template>
  <StackLayout>
    <Label :text="`Quantity: ${quantity}`" />
    <Label v-if="isLocked" text="Locked" />
    <Label v-else-if="isFull" text="No more room" />
    <Label v-else-if="remaining === 1" text="One left" />
    <Label v-else :text="`${remaining} left`" />
    <StackLayout orientation="horizontal">
      <Button text="-" @tap="remove" />
      <Button text="+" @tap="add" />
    </StackLayout>
    <Button :text="isLocked ? 'Unlock' : 'Lock'" @tap="toggle" />
    <template v-if="quantity >= limit / 2 && !isFull">
      <Label text="Past the middle" />
      <Label :text="`Limit: ${limit}`" />
    </template>
  </StackLayout>
</template>
