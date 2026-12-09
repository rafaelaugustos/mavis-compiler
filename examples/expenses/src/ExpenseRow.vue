<script setup lang="ts">
import type { Expense } from './models'

defineProps<{ expense: Expense }>()
const emit = defineEmits<{ open: []; toggle: []; remove: [] }>()
</script>

<template>
  <Column class="card">
    <Grid columns="auto 1fr auto">
      <Box col="0" class="mark">
        <Icon v-if="expense.isPaid" name="check-circle" class="icon paid" />
        <Icon v-else name="circle" class="icon" />
      </Box>
      <Button col="1" class="title" @click="emit('open')">{{ expense.title }}</Button>
      <Text col="2" class="amount">{{ expense.amount.toFixed(2) }}</Text>
    </Grid>
    <Grid columns="1fr auto auto" class="actions">
      <Text col="0" class="status">{{ expense.isPaid ? 'Paid' : 'Still to pay' }}</Text>
      <Button col="1" class="action" @click="emit('toggle')">{{
        expense.isPaid ? 'Undo' : 'Pay'
      }}</Button>
      <Button col="2" class="action remove" @click="emit('remove')">Remove</Button>
    </Grid>
  </Column>
</template>

<style scoped>
.card {
  background-color: white;
  border-radius: 16;
  padding: 14 16 8 16;
  margin-bottom: 10;
}
.mark {
  margin-right: 12;
}
.icon {
  width: 22;
  height: 22;
  tint-color: #c7c7cc;
}
.paid {
  tint-color: #34c759;
}
.title {
  font-size: 17;
  font-weight: 600;
  color: #1c1c1e;
}
.amount {
  font-size: 17;
  color: #1c1c1e;
}
.actions {
  margin-top: 6;
}
.status {
  font-size: 13;
  color: rgba(60, 60, 67, 0.6);
}
.action {
  font-size: 15;
  color: #007aff;
  padding: 6 0 6 16;
}
.remove {
  color: #ff3b30;
}
</style>
