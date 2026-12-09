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
  <StackLayout>
    <Label v-if="count" text="Some" />
    <Label v-else-if="name < 'm'" text="First half" />
    <Label v-else text="Neither" />
    <Label :text="`${ready ? 'yes' : 0}`" />
    <Label :text="`${name || 'Nobody'}`" />
    <Label :text="`${!name}`" />
    <Button text="Check" @tap="check" />
  </StackLayout>
</template>
