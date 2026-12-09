<script setup lang="ts">
import { ref, watch } from 'nativescript-vue'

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
  <StackLayout>
    <StackLayout orientation="horizontal">
      <Button v-for="star in stars" :key="star" :text="symbol(star)" @tap="rate(star)" />
    </StackLayout>
    <Label v-for="(step, index) in 3" :text="`Step ${step} comes at ${index}`" />
    <Label :text="`${rating} of ${stars}, after ${votes} votes`" />
    <Button text="More stars" @tap="stars++" />
  </StackLayout>
</template>
