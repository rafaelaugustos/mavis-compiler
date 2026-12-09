<script setup lang="ts">
import { ref } from 'vue'

const ready = ref(false)
const names = ref(['Ana'])
</script>

<template>
  <Stack>
    <Text v-else text="Alone" />
    <Text v-if="ready" text="Ready" />
    <Text text="Between" />
    <Text v-else-if="ready" text="Too late" />
    <Text v-if text="No condition" />
    <Text v-if="ready" v-else text="Both" />
    <Text v-if="ready" v-for="name in names" :text="name" />
    <template v-if="ready" class="group">
      <Text text="Wrapped" />
    </template>
  </Stack>
</template>
