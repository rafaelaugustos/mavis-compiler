<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
const count = ref(0)
const name = ref('')
</script>

<template>
  <Stack>
    <Text v-show text="No condition" />
    <Text v-show:now="visible" text="Shown" />
    <Input v-model.trim="name" />
    <Input v-model:[field]="name" />
    <Button text="Once" @click.once="count++" />
    <Button :[visible]="count" />
    <Button text="Nothing" @click />
    <template v-if="visible" v-show="visible">
      <Text text="Wrapped" />
    </template>
  </Stack>
</template>
