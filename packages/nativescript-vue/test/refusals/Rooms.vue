<script setup lang="ts">
import Badge from './parts/Badge.vue'
</script>

<template>
  <StackLayout>
    <Badge label="Across" />
    <StackLayout orientation="horizontal">
      <Badge label="Along" />
    </StackLayout>
    <GridLayout columns="*, auto">
      <Badge label="Share" />
      <Badge label="Along too" col="1" />
    </GridLayout>
  </StackLayout>
</template>
