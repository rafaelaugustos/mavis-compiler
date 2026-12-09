<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
const name = ref('')
const ready = ref(false)

function check() {
  if (count.value) {
    count.value = 0
  } else if (name.value == 'Ana') {
    count.value = 1
  }
}
</script>

<template>
  <Stack>
    <Text v-if="count" text="Some" />
    <Text v-else-if="name < 'm'" text="First half" />
    <Text v-else text="Neither" />
    <Text :text="`${ready ? 'yes' : 0}`" />
    <Text :text="`${name || 'Nobody'}`" />
    <Text :text="`${!name}`" />
    <Button text="Check" @click="check" />
  </Stack>
</template>
