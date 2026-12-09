<script setup lang="ts">
import { computed } from 'vue'
import type { Message } from './models'

const props = defineProps<{ message: Message }>()
const emit = defineEmits<{
  open: [message: Message]
  archive: [message: Message]
}>()

const minutes = computed(() => props.message.words / 200)
</script>

<template>
  <Stack axis="horizontal">
    <Text v-if="!message.sender.isKnown" text="?" />
    <Text :text="message.sender.name" />
    <Text :text="message.subject" />
    <Text v-if="minutes > 1" text="Long read" />
    <Toggle v-model="message.isRead" />
    <Button text="Open" @click="emit('open', message)" />
    <Button text="Archive" @click="emit('archive', props.message)" />
  </Stack>
</template>
