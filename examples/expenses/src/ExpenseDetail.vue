<script setup lang="ts">
import type { Expense } from './models'

defineProps<{ expenseId: number; expenses: Expense[] }>()
const emit = defineEmits<{ pay: [expense: Expense]; edit: [expense: Expense] }>()
</script>

<template>
  <Screen>
    <Toolbar title="Expense details" />
    <Column padding="24">
      <Column
        v-for="expense in expenses.filter((entry) => entry.id === expenseId)"
        :key="expense.id"
      >
        <Text font-weight="600">{{ expense.title }}</Text>
        <Text>{{ expense.amount.toFixed(2) }}</Text>
        <Text>{{ expense.isPaid ? 'Paid' : 'Still to pay' }}</Text>
        <Button @click="emit('edit', expense)">Edit amount</Button>
        <Button v-if="!expense.isPaid" @click="emit('pay', expense)">Mark as paid</Button>
      </Column>
    </Column>
  </Screen>
</template>
