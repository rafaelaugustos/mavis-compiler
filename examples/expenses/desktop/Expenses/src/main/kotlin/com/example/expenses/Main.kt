package com.example.expenses

import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import com.example.expenses.ui.Expenses

fun main() = application {
    Window(onCloseRequest = ::exitApplication, title = "Expenses") { Expenses() }
}
