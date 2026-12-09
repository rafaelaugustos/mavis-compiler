<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const score = ref(0)
const best = ref(0)
const moves = ref(0)
const trend = ref('Steady')
const banner = ref('')

const isWinning = computed(() => score.value >= 3)

watch(score, (value, previous) => {
  moves.value++
  trend.value = value > previous ? 'Up' : 'Down'
  if (value > best.value) {
    best.value = value
  }
})

watch(isWinning, announce, { immediate: true })

watch(
  () => moves.value >= 10,
  (isOver) => {
    if (isOver) score.value = 0
  },
)

function announce() {
  banner.value = isWinning.value ? 'You are winning' : 'Keep going'
}
</script>

<template>
  <StackLayout>
    <Label :text="banner" />
    <Label :text="`Score: ${score} (best ${best})`" />
    <Label :text="`${trend} after ${moves} moves`" />
    <StackLayout orientation="horizontal">
      <Button text="Lose" @tap="score--" />
      <Button text="Win" @tap="score++" />
    </StackLayout>
  </StackLayout>
</template>
