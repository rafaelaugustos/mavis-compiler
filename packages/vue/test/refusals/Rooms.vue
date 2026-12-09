<script setup lang="ts">
import Badge from './parts/Badge.vue'
</script>

<template>
  <Stack>
    <Badge label="Across" />
    <Stack axis="horizontal">
      <Badge label="Along" />
    </Stack>
    <Grid columns="1fr auto">
      <Badge label="Share" />
      <Badge label="Along too" col="1" />
    </Grid>
  </Stack>
</template>
