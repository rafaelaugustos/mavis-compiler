<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
const count = ref(0)
</script>

<template>
  <StackLayout>
    <Label v-if="visible" text="Shown" />
    <Label v-for="index in 3" :text="`Row ${index}`" />
    <Button text="Once" @tap.once="count++" />
    <Button :[visible]="count" />
  </StackLayout>
</template>
