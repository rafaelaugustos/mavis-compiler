<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
</script>

<template>
  <StackLayout>
    <Label :text="`Guests: ${names}`" />
    <Label v-for="(name, index) in names" :key="`${index}-${name}`" :text="name" />
  </StackLayout>
</template>
