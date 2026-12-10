---
title: 'WebSockets'
description: 'A WebSocket that a screen keeps open while it shows, with its messages as events.'
---

# WebSockets

`<Socket>` keeps a WebSocket open while its screen shows, and closes it when the screen goes. When the connection drops, it opens again: a second later at first, and up to half a minute later as it keeps failing. It sits in a `Screen`, as a [`Request`](/guide/http) does.

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const messages = ref<string[]>([])
const draft = ref('')
const outgoing = ref('')
const sends = ref(0)
const online = ref(false)
const problem = ref('')
const headers = computed((): Record<string, string> => ({ Authorization: 'Bearer token' }))

function send() {
  outgoing.value = draft.value
  sends.value++
  draft.value = ''
}
</script>

<template>
  <Screen>
    <Socket
      url="wss://chat.example.com/room"
      :headers="headers"
      :send="outgoing"
      :trigger="sends"
      @open="online = true"
      @message="(text) => messages.push(text)"
      @close="online = false"
      @error="(message) => (problem = message)"
    />
    <Column>
      <Text :text="online ? 'Online' : 'Connecting'" />
      <Text v-for="message in messages" :key="message" :text="message" />
      <Input v-model="draft" placeholder="Message" />
      <Button text="Send" @click="send" />
    </Column>
  </Screen>
</template>
```

| Attribute or event | What it is                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `url`              | A `ws://` or `wss://` URL. When it changes, the socket opens on the new one                      |
| `headers`          | A record of texts sent when it opens, as an `Authorization` token                                |
| `send`, `trigger`  | Sends the text of `send` each time `trigger` changes, as a write request does                    |
| `@open`            | The socket is open                                                                               |
| `@message`         | A message came, with its text                                                                    |
| `@close`           | An open socket closed; it opens again by itself                                                  |
| `@error`           | Something went wrong, with what: a connection that failed, or a message sent while it was closed |

A message is text: one that comes as bytes is read as UTF-8. In React, the events are `onOpen`, `onMessage`, `onClose` and `onError`; in Dart, the same names on `Socket`.

| Target          | What keeps it open                                             |
| --------------- | -------------------------------------------------------------- |
| SwiftUI         | `URLSessionWebSocketTask`, in a view modifier                  |
| Jetpack Compose | OkHttp's `WebSocket`, in a composable, pinged every 30 seconds |

An Android debug build reaches a `ws://` server on the computer as it reaches an [HTTP one](/guide/photos#a-server-on-your-computer).
