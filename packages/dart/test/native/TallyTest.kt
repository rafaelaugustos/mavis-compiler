import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import typewing.generated.ui.Tally

class TallyTest {
    @get:Rule val ui = createComposeRule()

    @Test fun watchesScoreAndWinningThreshold() = with(ui) {
        setContent { Tally() }
        onNodeWithText("Keep going").assertIsDisplayed()
        repeat(3) { onNodeWithText("Win").performClick() }
        onNodeWithText("You are winning").assertIsDisplayed()
        onNodeWithText("Up after 3 moves").assertIsDisplayed()
        onNodeWithText("Lose").performClick()
        onNodeWithText("Keep going").assertIsDisplayed()
        onNodeWithText("Score: 2 (best 3)").assertIsDisplayed()
        onNodeWithText("Down after 4 moves").assertIsDisplayed()
        Unit
    }
}
