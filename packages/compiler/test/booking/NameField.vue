<script setup lang="ts">
const name = defineModel<string>('name', { required: true })
const props = withDefaults(defineProps<{ hint?: string }>(), { hint: 'Guest name' })

function clear() {
  name.value = ''
}
</script>

<template>
  <Row spacing="8">
    <Input v-model="name" :placeholder="props.hint" />
    <Button text="Clear" @click="clear" />
  </Row>
</template>
