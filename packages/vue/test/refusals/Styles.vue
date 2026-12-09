<script setup lang="ts">
import { ref } from 'vue'

const size = ref(20)
const kind = ref('title')
</script>

<template>
  <Stack class="page wide" textAlignment="center">
    <Text text="Title" :class="kind" :fontSize="size" />
    <Text text="Sizes" width="50%" height="20px" margin="1 2 3 4 5" padding="-4" />
    <Text text="Paint" color="tomato" backgroundColor="#12345" opacity="2" fontWeight="650" />
    <Text text="Places" horizontalAlignment="middle" verticalAlignment="left" textAlignment="justify" />
    <Button text="Wrap" textWrap="true" />
    <Stack height="80" verticalAlignment="bottom" />
  </Stack>
</template>

<style scoped>
.page {
  padding: 16;
}
</style>
