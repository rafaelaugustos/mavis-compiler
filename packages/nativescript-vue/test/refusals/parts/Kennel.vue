<script setup lang="ts">
import type { Pet } from './kinds'

defineProps<{ pet: Pet }>()
</script>

<template>
  <Label :text="pet.name" />
</template>
