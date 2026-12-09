<script setup lang="ts">
import type { Task } from './models'

defineProps<{ task: Task }>()
const emit = defineEmits<{ toggle: [] }>()
</script>

<template>
  <Grid columns="auto 1fr auto" class="row">
    <Box col="0" class="mark">
      <Icon v-if="task.isDone" name="check-circle" class="icon done" />
      <Icon v-else name="circle" class="icon" />
    </Box>
    <Text col="1" class="title">{{ task.title }}</Text>
    <Button col="2" class="action" @click="emit('toggle')">{{
      task.isDone ? 'Undo' : 'Done'
    }}</Button>
  </Grid>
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
