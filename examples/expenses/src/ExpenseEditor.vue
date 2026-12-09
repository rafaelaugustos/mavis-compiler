<script setup lang="ts">
import { ref, watch } from 'vue'
const props = defineProps<{ originalAmount: number }>()
const emit = defineEmits<{ save: [amount: number]; cancel: [] }>()
const draft = ref('')
watch(
  () => props.originalAmount,
  (value) => {
    draft.value = value.toFixed(2)
  },
  { immediate: true },
)

function save() {
  const value = Number(draft.value)
  if (value > 0) emit('save', value)
}
</script>

<template>
  <Screen>
    <Toolbar title="Edit amount">
      <Action text="Cancel" placement="start" @click="emit('cancel')" />
      <Action text="Save" placement="end" @click="save" />
    </Toolbar>
    <Input v-model="draft" placeholder="Amount" padding="24" />
  </Screen>
</template>
