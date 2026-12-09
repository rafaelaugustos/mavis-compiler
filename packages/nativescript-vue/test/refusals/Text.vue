<script setup lang="ts">
import { ref } from 'vue'

const name = ref('World')
</script>

<template>
  <StackLayout>
    <Label>Hello {{ name }}</Label>
  </StackLayout>
</template>
