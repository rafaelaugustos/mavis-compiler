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
  <Stack>
    <Text :text="`Quantity: ${quantity}`" />
    <Text v-if="isLocked" text="Locked" />
    <Text v-else-if="isFull" text="No more room" />
    <Text v-else-if="remaining === 1" text="One left" />
    <Text v-else :text="`${remaining} left`" />
    <Stack axis="horizontal">
      <Button text="-" @click="remove" />
      <Button text="+" @click="add" />
    </Stack>
    <Button :text="isLocked ? 'Unlock' : 'Lock'" @click="toggle" />
    <template v-if="quantity >= limit / 2 && !isFull">
      <Text text="Past the middle" />
      <Text :text="`Limit: ${limit}`" />
    </template>
  </Stack>
</template>
