<script setup lang="ts">
import { ref } from 'vue'

const names = ref(['Ana'])
const backup = ref<string[]>([])
const rows = ref<string[][]>([])

function save() {
  backup.value = names.value
  rows.value.push(names.value)
  backup.value = []
}
</script>

<template>
  <Stack>
    <Button text="Add" @click="names.push('Bia')" />
    <Button text="Save" @click="save" />
    <Button text="Both" @click="rows = [names, backup]" />
  </Stack>
</template>
