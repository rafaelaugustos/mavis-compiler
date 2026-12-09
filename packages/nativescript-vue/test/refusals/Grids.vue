<script setup lang="ts">
import { ref } from 'vue'
import Badge from './parts/Badge.vue'

const isOpen = ref(true)
const names = ref(['Ana'])
</script>

<template>
  <StackLayout>
    <GridLayout>
      <Label text="One" />
      <Label text="Over" />
    </GridLayout>
    <GridLayout columns="*, auto" rows="auto, auto">
      <Label text="Both" />
    </GridLayout>
    <GridLayout columns="2*, *, 3x">
      <Label col="0" text="Wide" />
      <Label col="1" text="Narrow" />
    </GridLayout>
    <GridLayout columns="*, auto" horizontalAlignment="left">
      <Label col="0" text="Hugged" />
      <Label col="1" text="Star" />
    </GridLayout>
    <GridLayout columns="*, auto, 40">
      <Label col="0" text="Placed" horizontalAlignment="right" />
      <Label col="0" text="Twice" />
      <Label col="5" text="Past" />
      <Label v-if="isOpen" col="1" text="Maybe" />
      <Label v-for="name in names" :key="name" col="1" :text="name" />
      <Label col="2" width="20" text="Sized" />
    </GridLayout>
    <GridLayout rows="auto, *">
      <Label row="0" text="Header" />
      <Label row="1" text="Body" />
    </GridLayout>
    <Badge label="Loose" col="1" />
  </StackLayout>
</template>
