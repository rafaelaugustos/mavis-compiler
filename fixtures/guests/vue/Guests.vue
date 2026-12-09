<script setup lang="ts">
import { computed, ref } from 'vue'

const guests = ref<string[]>([])
const waiting = ref(['Ana', 'Bruno', 'Clara'])
const tables = ref([2, 4, 6])

const count = computed(() => guests.value.length)
const isEmpty = computed(() => count.value === 0)

function invite() {
  guests.value.push(`Guest ${count.value + 1}`)
}

function clear() {
  guests.value = []
}
</script>

<template>
  <Stack>
    <Text v-if="isEmpty" text="Nobody yet" />
    <template v-else>
      <Text :text="`${count} invited`" />
      <Text v-for="(guest, index) in guests" :key="index" :text="`${index + 1}. ${guest}`" />
    </template>
    <Button text="Invite" @click="invite" />
    <Button text="Clear" @click="clear" />
    <Stack v-for="name in waiting" :key="name" axis="horizontal">
      <Text :text="name" />
      <Button text="Seat" @click="guests.push(name)" />
    </Stack>
    <template v-for="(seats, position) in tables">
      <Text v-if="position === 0" :text="`Smallest table: ${seats}`" />
      <Text v-else :text="`Table for ${seats}`" />
    </template>
  </Stack>
</template>
