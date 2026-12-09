<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <Text :text="`Count: ${count}`" />
</template>

<style>
Text {
  font-size: 20;
}
</style>
