<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <Page actionBarHidden="maybe" class="page">
    <ActionBar title="Home" flat="true" class="bar">
      <NavigationButton text="Back" />
      <ActionItem ios.systemIcon="99" @tap="count++" />
      <ActionItem icon="res://plus" text="Add" @tap="count++" />
      <ActionItem ios.position="right" @tap="count++" />
      <ActionItem text="Edit" android.position="popup" @tap="count++" />
      <Label text="A title of its own" />
      <ActionItem v-for="step in count" :key="step" text="Step" @tap="count++" />
    </ActionBar>
    <ActionBar title="Another" />
    <StackLayout>
      <Page>
        <Label text="Inside" />
      </Page>
      <Frame>
        <Page>
          <Label text="Nested" />
        </Page>
      </Frame>
    </StackLayout>
    <Label text="Second" />
  </Page>
</template>

<style scoped>
.page {
  color: red;
}
.bar {
  background-color: #336699;
}
</style>
