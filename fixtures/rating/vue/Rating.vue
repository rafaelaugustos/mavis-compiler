<script setup lang="ts">
import { ref, watch } from 'vue'

const stars = ref(5)
const rating = ref(3)
const history = ref<number[]>([])
const votes = ref(0)

function rate(value: number) {
  rating.value = value
  history.value.push(value)
}

function symbol(position: number): string {
  return position <= rating.value ? '★' : '☆'
}

watch(
  history,
  () => {
    votes.value = history.value.length
  },
  { deep: true },
)
</script>

<template>
  <Stack>
    <Stack axis="horizontal">
      <Button v-for="star in stars" :key="star" :text="symbol(star)" @click="rate(star)" />
    </Stack>
    <Text v-for="(step, index) in 3" :text="`Step ${step} comes at ${index}`" />
    <Text :text="`${rating} of ${stars}, after ${votes} votes`" />
    <Button text="More stars" @click="stars++" />
  </Stack>
</template>
