package com.example.expenses.model

import androidx.compose.runtime.*

class Expense(
    val id: Long,
    val title: String,
    amount: Double,
    isPaid: Boolean,
) {
    var amount: Double by mutableStateOf(amount)
    var isPaid: Boolean by mutableStateOf(isPaid)
}
