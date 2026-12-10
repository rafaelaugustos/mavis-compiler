<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ title: string }>()

const open = ref(true)
</script>

<template>
  <Column class="panel" spacing="8">
    <Row spacing="8">
      <Text class="title" :text="title" />
      <Button :text="open ? 'Hide' : 'Show'" @click="open = !open" />
    </Row>
    <template v-if="open">
      <slot />
    </template>
    <Row spacing="8">
      <slot name="footer">
        <Text class="quiet" text="Nothing to do" />
      </slot>
    </Row>
  </Column>
</template>

<style scoped>
.panel {
  padding: 16;
  background-color: #f2f2f7;
  border-radius: 12;
}
.title {
  font-size: 18;
  font-weight: 600;
}
.quiet {
  color: #8e8e93;
}
</style>
