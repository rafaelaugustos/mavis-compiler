<script setup lang="ts">
import { ref, useSlots } from 'vue'
import Frame from './parts/Frame.vue'
import Bare from './parts/slots/Bare.vue'
import Page from './parts/slots/Page.vue'
import Scrolled from './parts/slots/Scrolled.vue'
import Split from './parts/slots/Split.vue'
import Tracked from './parts/slots/Tracked.vue'

const names = ref(['Ana'])
const isOpen = ref(false)
const slots = useSlots()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <Stack>
    <Frame>
      <template #aside><Text text="Aside" /></template>
    </Frame>
    <Frame>
      <template #footer>
        <Text v-for="name in names" :key="name" :text="name" />
      </template>
    </Frame>
    <Frame>
      <template #footer>
        <Text v-if="isOpen" text="Open" />
      </template>
    </Frame>
    <Frame>
      <Frame><Text text="Nested" /></Frame>
    </Frame>
    <Stack>
      <template #footer><Text text="Not a component" /></template>
    </Stack>
    <Scrolled><Text text="Scrolled" /></Scrolled>
    <Bare><Text text="Bare" /></Bare>
    <Split><Text text="Split" /></Split>
    <Tracked><Text text="Tracked" /></Tracked>
    <Page><Text text="Page" /></Page>
  </Stack>
</template>
