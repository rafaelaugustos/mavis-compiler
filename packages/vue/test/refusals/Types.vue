<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)

function reset() {
  count.value = 'zero'
}
</script>

<template>
  <Stack>
    <Text :text="`Total: ${total}`" />
    <Button text="Reset" @click="count = false" />
  </Stack>
</template>
