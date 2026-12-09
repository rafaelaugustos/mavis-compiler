<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'
import InboxRow from './InboxRow.vue'
import type { Message, Sender } from './models'

const ana = ref<Sender>({ name: 'Ana', isKnown: true })
const messages = ref<Message[]>([
  { id: 1, sender: { name: 'Ana', isKnown: true }, subject: 'Lunch on Friday', words: 40, isRead: false },
  { id: 2, sender: { name: 'Billing', isKnown: false }, subject: 'Your invoice', words: 320, isRead: true },
])
const archived = ref<Message[]>([])
const next = ref(3)

const unread = computed(() => messages.value.filter((message) => !message.isRead).length)

function open(message: Message) {
  message.isRead = true
}

function archive(message: Message) {
  messages.value = messages.value.filter((other) => other !== message)
  archived.value = [...archived.value, message]
}

function receive() {
  messages.value.push({
    id: next.value,
    sender: ana.value,
    subject: `Message ${next.value}`,
    words: next.value * 90,
    isRead: false,
  })
  next.value++
}
</script>

<template>
  <StackLayout>
    <Label :text="`${unread} unread, ${archived.length} archived`" />
    <InboxRow
      v-for="message in messages"
      :key="message.id"
      :message="message"
      @open="open"
      @archive="archive($event)"
    />
    <Button text="Receive" @tap="receive" />
  </StackLayout>
</template>
