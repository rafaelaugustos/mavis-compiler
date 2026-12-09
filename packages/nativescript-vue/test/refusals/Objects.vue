<script setup lang="ts">
import { ref } from 'vue'

interface Point {
  x: number
  y: number
}

interface Labeled extends Point {
  label: string
}

interface Box<T> {
  value: T
}

interface Draft {
  title: string
  note?: string
}

interface Actor {
  name: string
  act(): void
}

type Wide = { x: number; y: number; z: number }

const origin = ref<Point>({ x: 0, y: 0 })
const wide = ref<Wide>({ x: 0, y: 0, z: 0 })
const nested = ref({ inner: { depth: 1 } })
const maybe = ref<Point | null>(null)
const point = ref({ x: 0 })

function move(to: Point) {
  origin.value = wide.value
  origin.value = { ...to, x: 1 }
  to = origin.value
  origin.value.x = to?.y
}
</script>

<template>
  <StackLayout>
    <Label :text="origin.x.toFixed(1)" />
    <Button text="Move" @tap="move({ ...origin })" />
  </StackLayout>
</template>
