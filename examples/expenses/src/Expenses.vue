<script setup lang="ts">
import { computed, ref } from 'vue'
import ExpenseRow from './ExpenseRow.vue'
import ExpenseDetail from './ExpenseDetail.vue'
import ExpenseEditor from './ExpenseEditor.vue'
import type { Expense, ExpenseRoute } from './models'

const expenses = ref<Expense[]>([
  { id: 1, title: 'Rent', amount: 950, isPaid: true },
  { id: 2, title: 'Groceries', amount: 82.4, isPaid: false },
  { id: 3, title: 'Train pass', amount: 49, isPaid: false },
])
const path = ref<ExpenseRoute[]>([])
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

function pay(expense: Expense) {
  expense.isPaid = true
}

function showExpense(screen: 'detail' | 'edit', expense: Expense) {
  const route: ExpenseRoute = { screen, expense }
  path.value.push(route)
}

function goBack() {
  path.value.splice(-1, 1)
}

function saveAmount(expense: Expense, value: number) {
  expense.amount = value
  goBack()
}

function remove(expense: Expense) {
  const at = expenses.value.indexOf(expense)
  if (at !== -1) expenses.value.splice(at, 1)
}
</script>

<template>
  <Navigation v-model="path">
    <Screen class="page">
      <Toolbar title="Expenses" large-title>
        <Action v-if="isAdding" action="close" placement="start" @click="close" />
        <Action v-if="isAdding" text="Save" placement="end" @click="save" />
        <Action v-else action="add" placement="end" @click="isAdding = true" />
      </Toolbar>
      <Box>
        <Scroll>
          <Column class="list">
            <Grid columns="1fr auto" class="filter">
              <Text col="0" class="caption">Only what is still to pay</Text>
              <Toggle col="1" v-model="onlyOpen" />
            </Grid>
            <Text v-if="shown.length === 0" class="empty">Nothing to show</Text>
            <ExpenseRow
              v-for="expense in shown"
              :key="expense.id"
              :expense="expense"
              @open="showExpense('detail', expense)"
              @toggle="expense.isPaid = !expense.isPaid"
              @remove="remove(expense)"
            />
          </Column>
        </Scroll>
        <Glass v-if="isAdding" vertical-alignment="bottom" radius="26" class="composer">
          <Column>
            <Input v-model="title" placeholder="What was it for?" class="field" />
            <Input v-model="amount" placeholder="How much?" class="field" />
            <Text v-if="!canSave" class="hint">A name and an amount above zero</Text>
          </Column>
        </Glass>
        <Glass
          v-else
          columns="auto auto"
          vertical-alignment="bottom"
          horizontal-alignment="center"
          class="totals"
        >
          <Text col="0" class="figure">{{ total.toFixed(2) }} in all</Text>
          <Text col="1" class="figure due">{{ open.toFixed(2) }} to pay</Text>
        </Glass>
      </Box>
    </Screen>
    <template v-for="route in path">
      <ExpenseDetail
        v-if="route.screen === 'detail'"
        :expense-id="route.expense.id"
        :expenses="expenses"
        @edit="(expense) => showExpense('edit', expense)"
        @pay="pay"
      />
      <ExpenseEditor
        v-else
        :original-amount="route.expense.amount"
        @save="(value) => saveAmount(route.expense, value)"
        @cancel="goBack"
      />
    </template>
  </Navigation>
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
