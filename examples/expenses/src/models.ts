export interface Expense {
  id: number
  title: string
  amount: number
  isPaid: boolean
}

export interface ExpenseRoute {
  screen: 'detail' | 'edit'
  expense: Expense
}
