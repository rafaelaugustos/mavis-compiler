<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
const count = ref(0)
</script>

<template>
  <StackLayout>
    <Label v-show="visible" text="Shown" />
    <Label v-model="count" />
    <Button text="Once" @tap.once="count++" />
    <Button :[visible]="count" />
    <Button text="Nothing" @tap />
  </StackLayout>
</template>
