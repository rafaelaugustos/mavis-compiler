<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)

function reset() {
  count.value = 'zero'
}
</script>

<template>
  <StackLayout>
    <Label :text="`Total: ${total}`" />
    <Button text="Reset" @tap="count = false" />
  </StackLayout>
</template>
