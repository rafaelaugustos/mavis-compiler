<script setup lang="ts">
import { ref } from 'nativescript-vue'

const count = ref(0)

function increment() {
  count.value++
}
</script>

<template>
  <StackLayout>
    <Label :text="`Count: ${count}`" />
    <Button text="Increment" @tap="increment" />
  </StackLayout>
</template>
