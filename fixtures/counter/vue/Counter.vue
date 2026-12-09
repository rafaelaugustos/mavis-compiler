<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)

function increment() {
  count.value++
}
</script>

<template>
  <Column>
    <Text>Count: {{ count }}</Text>
    <Button @click="increment">Increment</Button>
  </Column>
</template>
