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
  <StackLayout>
    <Label v-if="isEmpty" text="Nobody yet" />
    <template v-else>
      <Label :text="`${count} invited`" />
      <Label v-for="(guest, index) in guests" :key="index" :text="`${index + 1}. ${guest}`" />
    </template>
    <Button text="Invite" @tap="invite" />
    <Button text="Clear" @tap="clear" />
    <StackLayout v-for="name in waiting" :key="name" orientation="horizontal">
      <Label :text="name" />
      <Button text="Seat" @tap="guests.push(name)" />
    </StackLayout>
    <template v-for="(seats, position) in tables">
      <Label v-if="position === 0" :text="`Smallest table: ${seats}`" />
      <Label v-else :text="`Table for ${seats}`" />
    </template>
  </StackLayout>
</template>
