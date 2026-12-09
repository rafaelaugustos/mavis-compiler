<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <Text :text="label" class="badge" />
</template>

<style scoped>
.badge {
  padding: 2 8;
  border-radius: 8;
  background-color: #eee;
}
</style>
