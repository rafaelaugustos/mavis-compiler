<script setup lang="ts">
import { ref } from 'vue'

const price = ref(9.5)
</script>

<template>
  <Label :text="`Price: ${price}`" />
</template>
