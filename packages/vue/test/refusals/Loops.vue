<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
</script>

<template>
  <Stack>
    <Text v-for="names" text="No item" />
    <Text v-for="(name, key, index) in names" :text="name" />
    <Text v-for="[first] in names" :text="first" />
    <template v-for="name in names" :key="name" :text="name">
      <Text :text="name" />
    </template>
  </Stack>
</template>
