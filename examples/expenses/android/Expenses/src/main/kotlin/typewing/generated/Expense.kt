package typewing.generated

import androidx.compose.runtime.*

class Expense(
    id: Long,
    title: String,
    amount: Double,
    isPaid: Boolean,
) {
    var id: Long by mutableStateOf(id)
    var title: String by mutableStateOf(title)
    var amount: Double by mutableStateOf(amount)
    var isPaid: Boolean by mutableStateOf(isPaid)
}
