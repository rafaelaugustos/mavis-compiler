<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <Screen toolbarHidden="maybe" class="page">
    <Toolbar title="Home" flat="true" class="bar">
      <BackButton text="Back" />
      <Action action="99" @click="count++" />
      <Action icon="res://plus" text="Add" @click="count++" />
      <Action placement="end" @click="count++" />
      <Action text="Edit" android.position="popup" @click="count++" />
      <Text text="A title of its own" />
      <Action v-for="step in count" :key="step" text="Step" @click="count++" />
    </Toolbar>
    <Toolbar title="Another" />
    <Stack>
      <Screen>
        <Text text="Inside" />
      </Screen>
      <Navigation>
        <Screen>
          <Text text="Nested" />
        </Screen>
      </Navigation>
    </Stack>
    <Text text="Second" />
  </Screen>
</template>

<style scoped>
.page {
  color: red;
}
.bar {
  background-color: #336699;
}
</style>
