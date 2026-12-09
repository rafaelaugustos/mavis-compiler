<script setup lang="ts">
import { ref } from 'vue'

const direction = ref('vertical')
</script>

<template>
  <StackLayout :orientation="direction" dock="top">
    <DockLayout stretchLastChild="true" />
    <Label text="Title" letterSpacing="2" @tap="direction = 'horizontal'">
      <Button text="Inside" />
    </Label>
  </StackLayout>
</template>
