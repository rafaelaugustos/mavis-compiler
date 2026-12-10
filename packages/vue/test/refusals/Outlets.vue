<script setup lang="ts">
import { ref } from 'vue'
import Frame from './parts/Frame.vue'

const count = ref(0)
const which = ref('footer')
</script>

<template>
  <Column>
    <slot :count="count" />
    <slot class="wide" />
    <slot :name="which" />
    <slot name="2nd" />
    <slot v-show="count > 0" />
    <Frame v-slot="scope"><Text text="Scoped" /></Frame>
    <Frame #default><Text text="On the tag" /></Frame>
    <Frame>
      <template #footer="{ total }"><Text text="Scoped" /></template>
      <template #[which]><Text text="Dynamic" /></template>
      <template v-if="count > 0" #header><Text text="Maybe" /></template>
    </Frame>
    <Frame>
      <template #footer><Text text="Once" /></template>
      <template #footer><Text text="Twice" /></template>
    </Frame>
    <Frame>
      <Text text="Between" />
      <template #default><Text text="Again" /></template>
    </Frame>
    <Text :text="$slots.footer ? 'Given' : 'Not given'" />
  </Column>
</template>
