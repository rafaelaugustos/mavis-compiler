<script setup lang="ts">
import Raising from './parts/Raising.vue'
</script>

<template>
  <Raising :count="1" on-change="Now" :half="0.5" />
</template>
