<script setup lang="ts">
import type { Expense } from './models'

defineProps<{ expense: Expense }>()
const emit = defineEmits<{ toggle: []; remove: [] }>()
</script>

<template>
  <StackLayout class="card">
    <GridLayout columns="auto, *, auto">
      <GridLayout col="0" class="mark">
        <Image v-if="expense.isPaid" src="sys://checkmark.circle.fill" class="icon paid" />
        <Image v-else src="sys://circle" class="icon" />
      </GridLayout>
      <Label col="1" :text="expense.title" class="title" />
      <Label col="2" :text="expense.amount.toFixed(2)" class="amount" />
    </GridLayout>
    <GridLayout columns="*, auto, auto" class="actions">
      <Label col="0" :text="expense.isPaid ? 'Paid' : 'Still to pay'" class="status" />
      <Button
        col="1"
        :text="expense.isPaid ? 'Undo' : 'Pay'"
        class="action"
        @tap="emit('toggle')"
      />
      <Button col="2" text="Remove" class="action remove" @tap="emit('remove')" />
    </GridLayout>
  </StackLayout>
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
