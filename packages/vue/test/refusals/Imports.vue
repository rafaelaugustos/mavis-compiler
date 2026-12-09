<script setup lang="ts">
import Row from './parts/Row.vue'
import Other from './parts/more/Row.vue'
import Ping from './parts/Ping.vue'
import Self from './parts/Self.vue'
</script>

<template>
  <Stack>
    <Row label="A" :count="1" :tags="[]" />
    <Other />
    <Ping />
    <Self />
  </Stack>
</template>
