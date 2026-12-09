<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  position: number
  title: string
  done: boolean
}>()
const emit = defineEmits<{
  toggle: [done: boolean]
  rename: [title: string]
  remove: []
}>()

const isEditing = ref(false)
const draft = ref('')

function edit() {
  draft.value = props.title
  isEditing.value = true
}

function save() {
  isEditing.value = false
  if (draft.value !== props.title) emit('rename', draft.value)
}
</script>

<template>
  <Stack axis="horizontal">
    <Text :text="`${position}.`" />
    <template v-if="isEditing">
      <Input v-model="draft" placeholder="Title" />
      <Button text="Save" @click="save" />
    </template>
    <template v-else>
      <Text :text="title" />
      <Button :text="done ? 'Undo' : 'Done'" @click="emit('toggle', !done)" />
      <Button text="Edit" @click="edit" />
      <Button text="Remove" @click="emit('remove')" />
    </template>
  </Stack>
</template>
