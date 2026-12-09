package typewing.generated

import androidx.compose.runtime.*

class ExpenseRoute(
    screen: String,
    expense: Expense,
) {
    var screen: String by mutableStateOf(screen)
    var expense: Expense by mutableStateOf(expense)
}
