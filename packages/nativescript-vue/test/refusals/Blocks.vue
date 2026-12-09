<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <Label :text="`Count: ${count}`" />
</template>

<style>
Label {
  font-size: 20;
}
</style>
