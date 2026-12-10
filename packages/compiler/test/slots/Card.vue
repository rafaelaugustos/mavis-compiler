<script setup lang="ts">
import Panel from './Panel.vue'

defineProps<{ heading: string }>()
</script>

<template>
  <Column>
    <Panel :title="heading">
      <slot />
      <template #footer>
        <Text text="Kept for later" />
      </template>
    </Panel>
  </Column>
</template>
