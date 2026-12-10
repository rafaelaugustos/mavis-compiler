import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import com.example.booking.ui.Booking

class BookingTest {
    @get:Rule val ui = createComposeRule()

    @Test fun modelsAssignTheParentAndDefaultsFillWhatIsLeftOut(): Unit = with(ui) {
        setContent { Booking() }
        val field = onNode(hasSetTextAction())

        field.assert(hasText("Ana"))
        onNodeWithText("Guests: 2").assertIsDisplayed()
        onNodeWithText("Count: 1").assertIsDisplayed()
        onNodeWithText("Total: 3 2").assertIsDisplayed()
        onNodeWithText("Nights: 1 2").assertIsDisplayed()

        onAllNodesWithText("+")[0].performClick()
        onNodeWithText("Guests: 3").assertIsDisplayed()
        onNodeWithText("Total: 4.5 2").assertIsDisplayed()
        onAllNodesWithText("1 changes").assertCountEquals(1)

        onAllNodesWithText("+")[1].performClick()
        onNodeWithText("Count: 8").assertIsDisplayed()
        onNodeWithText("Nights: 8 2").assertIsDisplayed()
        onNodeWithText("Total: 36 2").assertIsDisplayed()
        onAllNodesWithText("1 changes").assertCountEquals(2)

        onNode(isToggleable()).performClick()
        onNodeWithText("Total: 24 2").assertIsDisplayed()

        onAllNodesWithText("-")[1].performClick()
        onNodeWithText("Count: 1").assertIsDisplayed()
        onAllNodesWithText("-")[1].performClick()
        onNodeWithText("Count: 1").assertIsDisplayed()
        onNodeWithText("2 changes").assertIsDisplayed()

        onNodeWithText("Clear").performClick()
        field.assert(hasText(""))
        field.performTextInput("Bo")
        field.assert(hasText("Bo"))

        onNodeWithText("Reset").performClick()
        onNodeWithText("Guests: 1").assertIsDisplayed()
        onNodeWithText("Total: 1 2").assertIsDisplayed()
        field.assert(hasText(""))
    }
}
