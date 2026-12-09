<script setup lang="ts">
import { ref } from 'vue'
import Badge from './parts/Badge.vue'

const isOpen = ref(true)
const names = ref(['Ana'])
</script>

<template>
  <Stack>
    <Grid columns="1fr auto" rows="auto auto">
      <Text text="Both" />
    </Grid>
    <Grid columns="2fr 1fr 3x">
      <Text col="0" text="Wide" />
      <Text col="1" text="Narrow" />
    </Grid>
    <Grid columns="1fr auto" horizontalAlignment="left">
      <Text col="0" text="Hugged" />
      <Text col="1" text="Star" />
    </Grid>
    <Grid columns="1fr auto 40">
      <Text col="0" text="Placed" horizontalAlignment="right" />
      <Text col="0" text="Twice" />
      <Text col="5" text="Past" />
      <Text v-if="isOpen" col="1" text="Maybe" />
      <Text v-for="name in names" :key="name" col="1" :text="name" />
      <Text col="2" width="20" text="Sized" />
    </Grid>
    <Grid rows="auto 1fr">
      <Text row="0" text="Header" />
      <Text row="1" text="Body" />
    </Grid>
    <Badge label="Loose" col="1" />
  </Stack>
</template>
