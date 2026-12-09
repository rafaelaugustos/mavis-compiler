<script setup lang="ts">
import { ref } from 'vue'

const size = ref(20)
const kind = ref('title')
</script>

<template>
  <StackLayout class="page wide" textAlignment="center">
    <Label text="Title" :class="kind" :fontSize="size" />
    <Label text="Sizes" width="50%" height="20px" margin="1 2 3 4 5" padding="-4" />
    <Label text="Paint" color="tomato" backgroundColor="#12345" opacity="2" fontWeight="650" />
    <Label text="Places" horizontalAlignment="middle" verticalAlignment="left" textAlignment="justify" />
    <Button text="Wrap" textWrap="true" />
    <StackLayout height="80" verticalAlignment="bottom" />
  </StackLayout>
</template>

<style scoped>
.page {
  padding: 16;
}
</style>
