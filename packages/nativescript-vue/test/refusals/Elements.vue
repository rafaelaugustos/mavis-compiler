<script setup lang="ts">
import { ref } from 'vue'

const direction = ref('vertical')
</script>

<template>
  <StackLayout :orientation="direction" class="page">
    <GridLayout rows="auto, *" />
    <Label text="Title" fontSize="20" @tap="direction = 'horizontal'">
      <Button text="Inside" />
    </Label>
  </StackLayout>
</template>
