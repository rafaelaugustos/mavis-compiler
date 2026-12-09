<script setup lang="ts">
import { ref } from 'vue'

const ready = ref(false)
const names = ref(['Ana'])
</script>

<template>
  <StackLayout>
    <Label v-else text="Alone" />
    <Label v-if="ready" text="Ready" />
    <Label text="Between" />
    <Label v-else-if="ready" text="Too late" />
    <Label v-if text="No condition" />
    <Label v-if="ready" v-else text="Both" />
    <Label v-if="ready" v-for="name in names" :text="name" />
    <template v-if="ready" class="group">
      <Label text="Wrapped" />
    </template>
  </StackLayout>
</template>
