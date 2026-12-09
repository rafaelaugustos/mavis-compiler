import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import typewing.generated.Expenses

class ExpensesTest {
    @get:Rule val ui = createComposeRule()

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
