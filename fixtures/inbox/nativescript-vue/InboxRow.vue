<script setup lang="ts">
import { computed } from 'nativescript-vue'
import type { Message } from './models'

const props = defineProps<{ message: Message }>()
const emit = defineEmits<{
  open: [message: Message]
  archive: [message: Message]
}>()

const minutes = computed(() => props.message.words / 200)
</script>

<template>
  <StackLayout orientation="horizontal">
    <Label v-if="!message.sender.isKnown" text="?" />
    <Label :text="message.sender.name" />
    <Label :text="message.subject" />
    <Label v-if="minutes > 1" text="Long read" />
    <Switch v-model="message.isRead" />
    <Button text="Open" @tap="emit('open', message)" />
    <Button text="Archive" @tap="emit('archive', props.message)" />
  </StackLayout>
</template>
