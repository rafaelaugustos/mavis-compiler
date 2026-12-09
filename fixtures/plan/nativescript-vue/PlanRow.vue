<script setup lang="ts">
defineProps<{ label: string; value: string }>()
</script>

<template>
  <GridLayout columns="*, auto" class="row">
    <Label col="0" :text="label" />
    <Label col="1" :text="value" class="value" />
  </GridLayout>
</template>

<style scoped>
.row {
  padding: 12 0;
}
.value {
  color: #8e8e93;
}
Label {
  font-size: 17;
}
</style>
