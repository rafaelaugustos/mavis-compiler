import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import com.example.expenses.designsystem.TwAction
import com.example.expenses.designsystem.TwNavigation
import com.example.expenses.ui.Expenses

class ExpensesTest {
    @get:Rule val ui = createComposeRule()

    @OptIn(ExperimentalTestApi::class)
    @Test fun payFromDetailsAndReturnToFilteredList() = with(ui) {
        setContent { Expenses() }
        onNode(isToggleable()).performClick()
        onNodeWithText("Groceries").performClick()
        onNodeWithText("Expense details").assertIsDisplayed()
        onNodeWithText("82.40").assertIsDisplayed()
        onNodeWithText("Mark as paid").performClick()
        onNodeWithText("Paid").assertIsDisplayed()
        onNodeWithText("Back").performClick()
        onNode(isToggleable()).assertIsOn()
        onNodeWithText("Groceries").assertDoesNotExist()
        onNodeWithText("1081.40 in all").assertIsDisplayed()
        onNodeWithText("49.00 to pay").assertIsDisplayed()
        onNodeWithText("Train pass").performClick()
        onNodeWithText("49.00").assertIsDisplayed()
        onRoot().performKeyInput { pressKey(androidx.compose.ui.input.key.Key.Escape) }
        onNodeWithText("Train pass").assertIsDisplayed()
        onNodeWithText("Back").assertDoesNotExist()
        Unit
    }

    @OptIn(ExperimentalTestApi::class)
    @Test fun editOnASecondDestinationAndReturnThroughTheSameStack() = with(ui) {
        setContent { Expenses() }
        onNode(isToggleable()).performClick()
        onNodeWithText("Groceries").performClick()

        fun edit() {
            onNodeWithText("Edit amount").performClick()
            onNodeWithContentDescription("Amount").assertTextContains("82.40")
                .performTextReplacement("80.00")
        }

        edit()
        onNodeWithText("Cancel").performClick()
        onNodeWithText("82.40").assertIsDisplayed()

        edit()
        onRoot().performKeyInput { pressKey(androidx.compose.ui.input.key.Key.Escape) }
        onNodeWithText("82.40").assertIsDisplayed()

        edit()
        onNodeWithText("Save").performClick()
        onNodeWithText("Expense details").assertIsDisplayed()
        onNodeWithText("80.00").assertIsDisplayed()
        onNodeWithText("Back").performClick()
        onNode(isToggleable()).assertIsOn()
        onNodeWithText("Groceries").assertIsDisplayed()
        onNodeWithText("Rent").assertDoesNotExist()
        onNodeWithText("1079.00 in all").assertIsDisplayed()
        onNodeWithText("129.00 to pay").assertIsDisplayed()
        Unit
    }

    @Test fun repeatedIdsKeepSeparateStateUntilPopped() = with(ui) {
        setContent {
            var path by remember { mutableStateOf(emptyList<String>()) }
            TwNavigation(path, { path = it }, Modifier, root = {
                TwAction("Open", null) { path = listOf("item") }
            }) { id, back ->
                var edits by remember { mutableIntStateOf(0) }
                Column {
                    TwAction("Edits $edits", null) { edits++ }
                    TwAction("Push again", null) { path = path + id }
                    TwAction("Go back", null, back)
                }
            }
        }
        onNodeWithText("Open").performClick()
        onNodeWithText("Edits 0").performClick()
        onNodeWithText("Push again").performClick()
        onNodeWithText("Edits 0").assertIsDisplayed()
        onNodeWithText("Go back").performClick()
        onNodeWithText("Edits 1").assertIsDisplayed()
        onNodeWithText("Go back").performClick()
        onNodeWithText("Open").performClick()
        onNodeWithText("Edits 0").assertIsDisplayed()
        Unit
    }

    @Test fun addPayFilterAndRemove() = with(ui) {
        setContent { Expenses() }
        val total = onNodeWithText("1081.40 in all").assertIsDisplayed().fetchSemanticsNode()
        val lastExpense = onNodeWithText("Train pass").fetchSemanticsNode()
        assertTrue("The totals belong below the expense list", total.boundsInRoot.top > lastExpense.boundsInRoot.bottom)
        onNodeWithContentDescription("Add").performClick()
        onNodeWithContentDescription("What was it for?").performTextInput("Coffee")
        onNodeWithContentDescription("How much?").performTextInput("3.50")
        onNodeWithText("Save").performClick()
        onNodeWithText("1084.90 in all").assertIsDisplayed()
        onNodeWithText("134.90 to pay").assertIsDisplayed()
        onAllNodesWithText("Pay").onFirst().performClick()
        onNodeWithText("52.50 to pay").assertIsDisplayed()
        onNode(isToggleable()).performClick()
        onNodeWithText("Rent").assertDoesNotExist()
        onAllNodesWithText("Remove").onFirst().performClick()
        onNodeWithText("Train pass").assertDoesNotExist()
        onNodeWithText("Coffee").assertIsDisplayed()
        onNodeWithText("3.50 to pay").assertIsDisplayed()
        Unit
    }
}
