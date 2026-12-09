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
  <StackLayout>
    <Label :text="title" />
    <Label :text="'Total: ' + (home + away)" />
    <StackLayout orientation="horizontal">
      <Button :text="`Home ${home}`" @tap="home++" />
      <Button :text="`Away ${away}`" @tap="away += 1" />
    </StackLayout>
    <Button text="Reset" @tap="reset()" />
  </StackLayout>
</template>
