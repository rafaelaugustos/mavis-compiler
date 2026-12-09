<script setup lang="ts">
import { ref } from 'vue'

const price = ref(9.5)
</script>

<template>
  <Label v-for="n in price" :key="n" :text="`Price: ${price}`" />
</template>
