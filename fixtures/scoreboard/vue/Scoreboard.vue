<script setup lang="ts">
import { ref } from 'vue'

const title = ref('Scoreboard')
const home = ref(0)
const away = ref(0)

const reset = () => {
  home.value = 0
  away.value = 0
}
</script>

<template>
  <Stack>
    <Text :text="title" />
    <Text :text="'Total: ' + (home + away)" />
    <Stack axis="horizontal">
      <Button :text="`Home ${home}`" @click="home++" />
      <Button :text="`Away ${away}`" @click="away += 1" />
    </Stack>
    <Button text="Reset" @click="reset()" />
  </Stack>
</template>
