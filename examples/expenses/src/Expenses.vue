<script setup lang="ts">
import { computed, ref } from 'nativescript-vue'
import ExpenseRow from './ExpenseRow.vue'
import type { Expense } from './models'

const expenses = ref<Expense[]>([
  { id: 1, title: 'Rent', amount: 950, isPaid: true },
  { id: 2, title: 'Groceries', amount: 82.4, isPaid: false },
  { id: 3, title: 'Train pass', amount: 49, isPaid: false },
])
const nextId = ref(4)
const title = ref('')
const amount = ref('')
const isAdding = ref(false)
const onlyOpen = ref(false)

const shown = computed(() => expenses.value.filter((expense) => !onlyOpen.value || !expense.isPaid))
const total = computed(() => expenses.value.reduce((sum, expense) => sum + expense.amount, 0))
const open = computed(() =>
  expenses.value
    .filter((expense) => !expense.isPaid)
    .reduce((sum, expense) => sum + expense.amount, 0),
)
const entered = computed(() => Number(amount.value))
const canSave = computed(() => title.value.trim().length > 0 && entered.value > 0)

function close() {
  title.value = ''
  amount.value = ''
  isAdding.value = false
}

function save() {
  if (!canSave.value) return
  expenses.value.push({
    id: nextId.value,
    title: title.value.trim(),
    amount: entered.value,
    isPaid: false,
  })
  nextId.value++
  close()
}

function remove(expense: Expense) {
  const at = expenses.value.indexOf(expense)
  if (at !== -1) expenses.value.splice(at, 1)
}
</script>

<template>
  <Frame>
    <Page class="page">
      <ActionBar title="Expenses" iosLargeTitle="true">
        <ActionItem v-if="isAdding" ios.systemIcon="24" ios.position="left" @tap="close" />
        <ActionItem v-if="isAdding" text="Save" ios.position="right" @tap="save" />
        <ActionItem v-else ios.systemIcon="4" ios.position="right" @tap="isAdding = true" />
      </ActionBar>
      <GridLayout>
        <ScrollView>
          <StackLayout class="list">
            <GridLayout columns="*, auto" class="filter">
              <Label col="0" text="Only what is still to pay" class="caption" />
              <Switch col="1" v-model="onlyOpen" />
            </GridLayout>
            <Label v-if="shown.length === 0" text="Nothing to show" class="empty" />
            <ExpenseRow
              v-for="expense in shown"
              :key="expense.id"
              :expense="expense"
              @toggle="expense.isPaid = !expense.isPaid"
              @remove="remove(expense)"
            />
          </StackLayout>
        </ScrollView>
        <GlassView v-if="isAdding" verticalAlignment="bottom" glassRadius="26" class="composer">
          <StackLayout>
            <TextField v-model="title" hint="What was it for?" class="field" />
            <TextField v-model="amount" hint="How much?" class="field" />
            <Label v-if="!canSave" text="A name and an amount above zero" class="hint" />
          </StackLayout>
        </GlassView>
        <GlassView
          v-else
          columns="auto, auto"
          verticalAlignment="bottom"
          horizontalAlignment="center"
          class="totals"
        >
          <Label col="0" :text="`${total.toFixed(2)} in all`" class="figure" />
          <Label col="1" :text="`${open.toFixed(2)} to pay`" class="figure due" />
        </GlassView>
      </GridLayout>
    </Page>
  </Frame>
</template>

<style scoped>
.page {
  background-color: #f2f2f7;
}
.list {
  padding: 8 16 96 16;
}
.filter {
  padding: 6 4 14 4;
}
.caption {
  color: #1c1c1e;
}
.empty {
  color: rgba(60, 60, 67, 0.6);
  text-align: center;
  margin-top: 32;
}
.composer {
  margin: 0 16 12 16;
  padding: 10 18;
}
.field {
  padding: 10 0;
}
.hint {
  font-size: 13;
  padding-bottom: 8;
}
.totals {
  margin-bottom: 12;
  padding: 14 22;
}
.figure {
  font-weight: 600;
}
.due {
  color: #ff3b30;
  margin-left: 16;
}
</style>
