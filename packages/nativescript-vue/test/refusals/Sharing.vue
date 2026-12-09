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
  <StackLayout>
    <Button text="Add" @tap="names.push('Bia')" />
    <Button text="Save" @tap="save" />
    <Button text="Both" @tap="rows = [names, backup]" />
  </StackLayout>
</template>
