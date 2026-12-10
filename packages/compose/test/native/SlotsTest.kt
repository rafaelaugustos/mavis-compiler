import androidx.compose.foundation.text.BasicText
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import com.example.board.ui.Board
import com.example.board.ui.Panel

class SlotsTest {
    @get:Rule val ui = createComposeRule()

    @Test fun givenContentReadsAndChangesTheStateOfWhatGivesIt() {
        with(ui) {
            setContent { Board() }
            onNodeWithText("Pack").assertIsDisplayed()
            onNodeWithText("Fly").assertIsDisplayed()
            onNodeWithText("1 left").assertIsDisplayed()
            onAllNodes(isToggleable()).onFirst().performClick()
            onNodeWithText("0 left").assertIsDisplayed()
            onNodeWithText("Clear done").performClick()
            onNodeWithText("Pack").assertDoesNotExist()
            onNodeWithText("Fly").assertDoesNotExist()
        }
    }

    @Test fun aSlotThatIsNotGivenShowsItsFallback() {
        with(ui) {
            setContent { Board() }
            onNodeWithText("Nothing yet").assertIsDisplayed()
            onNodeWithText("Nothing to do").assertIsDisplayed()
            onNodeWithText("Read the guide").assertIsDisplayed()
            onNodeWithText("Kept for later").assertIsDisplayed()
        }
    }

    @Test fun theStateOfTheComponentDecidesWhereItsSlotShows() {
        with(ui) {
            setContent { Board() }
            onAllNodesWithText("Hide").onFirst().performClick()
            onNodeWithText("Pack").assertDoesNotExist()
            onNodeWithText("Clear done").assertIsDisplayed()
            onAllNodesWithText("Show").onFirst().performClick()
            onNodeWithText("Pack").assertIsDisplayed()
        }
    }

    @Test fun aComposableTakesSlotsAsLambdas() {
        with(ui) {
            setContent {
                Panel(title = "Native", footer = { BasicText("Footer") }) {
                    BasicText("Body")
                }
            }
            onNodeWithText("Body").assertIsDisplayed()
            onNodeWithText("Footer").assertIsDisplayed()
            onNodeWithText("Nothing to do").assertDoesNotExist()
        }
    }
}
