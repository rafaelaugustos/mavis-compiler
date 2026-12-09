<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
const count = ref(0)
const name = ref('')
</script>

<template>
  <StackLayout>
    <Label v-show text="No condition" />
    <Label v-show:now="visible" text="Shown" />
    <TextField v-model.trim="name" />
    <TextField v-model:text="name" />
    <Button text="Once" @tap.once="count++" />
    <Button :[visible]="count" />
    <Button text="Nothing" @tap />
    <template v-if="visible" v-show="visible">
      <Label text="Wrapped" />
    </template>
  </StackLayout>
</template>
