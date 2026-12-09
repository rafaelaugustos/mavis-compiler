<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
</script>

<template>
  <Stack>
    <Text :text="`Guests: ${names}`" />
    <Text v-for="(name, index) in names" :key="`${index}-${name}`" :text="name" />
  </Stack>
</template>
