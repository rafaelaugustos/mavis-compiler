<script setup lang="ts">
import { ref } from 'nativescript-vue'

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
  <StackLayout orientation="horizontal">
    <Label :text="`${position}.`" />
    <template v-if="isEditing">
      <TextField v-model="draft" hint="Title" />
      <Button text="Save" @tap="save" />
    </template>
    <template v-else>
      <Label :text="title" />
      <Button :text="done ? 'Undo' : 'Done'" @tap="emit('toggle', !done)" />
      <Button text="Edit" @tap="edit" />
      <Button text="Remove" @tap="emit('remove')" />
    </template>
  </StackLayout>
</template>
