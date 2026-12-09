<script setup lang="ts">
import type { Task } from './models'

defineProps<{ task: Task }>()
const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <GridLayout columns="auto, *, auto" class="row">
    <GridLayout col="0" class="mark">
      <Image v-if="task.isDone" src="sys://checkmark.circle.fill" class="icon done" />
      <Image v-else src="sys://circle" class="icon" />
    </GridLayout>
    <Label col="1" :text="task.title" class="title" />
    <Button col="2" :text="task.isDone ? 'Undo' : 'Done'" class="action" @tap="emit('toggle')" />
  </GridLayout>
</template>

<style scoped>
.row {
  padding: 12 0;
}
.mark {
  margin-right: 12;
}
.icon {
  width: 22;
  height: 22;
  tint-color: #c7c7cc;
}
.done {
  tint-color: #34c759;
}
.title {
  font-size: 17;
}
.action {
  font-size: 15;
  padding: 6 0 6 16;
}
</style>
