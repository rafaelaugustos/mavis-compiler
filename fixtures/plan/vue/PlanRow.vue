<script setup lang="ts">
defineProps<{ label: string; value: string }>()
</script>

<template>
  <Grid columns="1fr auto" class="row">
    <Text col="0" :text="label" />
    <Text col="1" :text="value" class="value" />
  </Grid>
</template>

<style scoped>
.row {
  padding: 12 0;
}
.value {
  color: #8e8e93;
}
Text {
  font-size: 17;
}
</style>
