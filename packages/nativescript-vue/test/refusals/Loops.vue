<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
</script>

<template>
  <StackLayout>
    <Label v-for="names" text="No item" />
    <Label v-for="(name, key, index) in names" :text="name" />
    <Label v-for="[first] in names" :text="first" />
    <template v-for="name in names" :key="name" :text="name">
      <Label :text="name" />
    </template>
  </StackLayout>
</template>
