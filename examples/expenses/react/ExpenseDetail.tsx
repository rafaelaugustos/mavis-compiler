import { Button, Column, Text } from '@rafaelaugusto/typewing-react/ui'
import type { Expense } from '../src/models'

interface Props {
  expenseId: number
  expenses: Expense[]
  onPay: (expense: Expense) => void
}

export default function ExpenseDetail({ expenseId, expenses, onPay }: Props) {
  return (
    <Column padding={24}>
      {expenses
        .filter((entry) => entry.id === expenseId)
        .map((expense) => (
          <Column key={expense.id}>
            <Text fontWeight={600}>{expense.title}</Text>
            <Text>{expense.amount.toFixed(2)}</Text>
            <Text>{expense.isPaid ? 'Paid' : 'Still to pay'}</Text>
            {!expense.isPaid && <Button onClick={() => onPay(expense)}>Mark as paid</Button>}
          </Column>
        ))}
    </Column>
  )
}
