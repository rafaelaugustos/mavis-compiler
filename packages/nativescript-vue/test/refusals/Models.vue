<script setup lang="ts">
import { computed, ref } from 'vue'

const count = ref(0)
const name = ref('')
const shout = computed(() => `${name.value}!`)
const names = ref(['Ana'])
</script>

<template>
  <StackLayout>
    <TextField v-model="count" />
    <Switch v-model="name" />
    <TextField hint="No model" />
    <Switch />
    <Label v-model="name" />
    <TextField v-model="shout" />
    <TextField v-for="item in names" v-model="item" />
    <TextField v-model="name" text="Twice" />
    <Label v-show="count" text="Not a boolean" />
  </StackLayout>
</template>
