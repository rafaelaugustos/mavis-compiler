<script setup lang="ts">
import { computed, ref } from 'vue'

const count = ref(0)
const name = ref('')
const shout = computed(() => `${name.value}!`)
const names = ref(['Ana'])
</script>

<template>
  <Stack>
    <Input v-model="count" />
    <Toggle v-model="name" />
    <Input placeholder="No model" />
    <Toggle />
    <Text v-model="name" />
    <Input v-model="shout" />
    <Input v-for="item in names" v-model="item" />
    <Input v-model="name" text="Twice" />
    <Input v-model:text="name" />
    <Text v-show="count" text="Not a boolean" />
  </Stack>
</template>
