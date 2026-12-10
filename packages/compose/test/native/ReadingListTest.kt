import androidx.compose.runtime.*
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.Assert.*
import com.example.readinglist.data.TwCodecs
import com.example.readinglist.data.TwStore
import com.example.readinglist.model.Book
import com.example.readinglist.ui.ReadingList

class ReadingListTest {
    @get:Rule val ui = createComposeRule()
    @get:Rule val directory = TemporaryFolder()

    @Test fun corruptOrIncompatibleEntriesRestoreTheDefault() {
        val store = TwStore(directory.root)
        val codec = TwCodecs.list(Book.__twCodec)
        val key = "books/読み"
        for (invalid in listOf("{", "false", "[42]", "[{}]", """[{"title":"Dune","read":1}]""")) {
            assertTrue(store.write(key, invalid))
            assertEquals("Default", store.read(key, codec) { listOf(Book("Default", false)) }.single().title)
        }
        assertTrue(store.write(key, codec.encode(listOf(Book("Solaris", true))).toString()))
        assertEquals("Solaris", TwStore(directory.root).read(key, codec) { emptyList() }.single().title)
    }

    @Test fun savesRowsAndFilterAcrossReopen() = with(ui) {
        val previous = System.getProperty("typewing.storage.dir")
        System.setProperty("typewing.storage.dir", directory.root.path)
        try {
            val generation = mutableStateOf(0)
            setContent { key(generation.value) { ReadingList() } }
            fun reopen() {
                runOnIdle { generation.value++ }
                waitForIdle()
            }
            fun select(value: String) {
                onNodeWithText("Show books").performClick()
                onNode(hasText(value) and isSelectable()).performClick()
            }

            onNodeWithText("Add").performClick()
            onNodeWithContentDescription("Book title").performTextInput("Discarded")
            onNodeWithText("Cancel").performClick()
            onNodeWithText("Discarded").assertDoesNotExist()
            onNodeWithText("Add").performClick()
            onNodeWithContentDescription("Book title").performTextInput("Solaris")
            onNodeWithText("Save").performClick()
            onNodeWithText("Solaris").assertIsDisplayed()
            onAllNodesWithText("Mark read").onFirst().performClick()
            select("Unread")
            onNodeWithText("Dune").assertDoesNotExist()

            reopen()
            onNodeWithText("Unread").assertIsDisplayed()
            onNodeWithText("Solaris").assertIsDisplayed()
            onNodeWithText("Dune").assertDoesNotExist()
            onNodeWithText("Remove").performClick()
            onNodeWithText("Cancel").performClick()
            onNodeWithText("Solaris").assertIsDisplayed()
            onNodeWithText("Remove").performClick()
            onNodeWithText("Delete").performClick()
            reopen()
            onNodeWithText("Solaris").assertDoesNotExist()
            select("All")
            onNodeWithText("Dune").assertIsDisplayed()
            onNodeWithText("Mark unread").assertIsDisplayed()
        } finally {
            if (previous == null) System.clearProperty("typewing.storage.dir")
            else System.setProperty("typewing.storage.dir", previous)
        }
        Unit
    }
}
