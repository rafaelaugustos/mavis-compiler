<script setup lang="ts">
import type { Pet } from './kinds'

defineProps<{ pet: Pet }>()
</script>

<template>
  <Text :text="pet.name" />
</template>
