<script setup lang="ts">
import { reactive, watch } from 'vue'

const list = reactive([1, 2])
const nested = reactive({ inner: { depth: 1 } })
let draft = reactive({ title: '' })
const form = reactive({ name: '', age: 0 })

watch(form, () => {
  form.age++
})
</script>

<template>
  <Text text="Reactive" />
</template>
