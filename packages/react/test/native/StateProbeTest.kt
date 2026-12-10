import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import typewing.generated.ui.StateProbe

class StateProbeTest {
    @get:Rule val ui = createComposeRule()

    @Test fun renderSnapshotsAndPendingUpdates(): Unit = with(ui) {
        setContent { StateProbe() }
        onNodeWithText("Step").performClick()
        onNodeWithText("Count 2, seen 0, previous 0, initial 0").assertIsDisplayed()
        onNodeWithText("Step").performClick()
        onNodeWithText("Count 4, seen 2, previous 2, initial 0").assertIsDisplayed()
    }

    @Test fun arrayIdentityAndControlledInput(): Unit = with(ui) {
        setContent { StateProbe() }
        onNodeWithText("Effects 1").assertIsDisplayed()
        onNodeWithText("Child effects 1").assertIsDisplayed()
        onNodeWithText("Keep items").performClick()
        onNodeWithText("Effects 1").assertIsDisplayed()
        onNodeWithText("Copy items").performClick()
        onNodeWithText("Effects 2").assertIsDisplayed()
        onNodeWithText("Child effects 2").assertIsDisplayed()
        onNodeWithContentDescription("Name").performTextInput("Rafael")
        onNodeWithText("Hello Rafael").assertIsDisplayed()
        onNodeWithText("Effects 2").assertIsDisplayed()
        onNodeWithText("Child effects 2").assertIsDisplayed()
    }
}
