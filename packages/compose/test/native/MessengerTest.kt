package com.example.messenger

import com.example.messenger.data.*
import com.example.messenger.designsystem.*
import com.example.messenger.ui.*
import com.example.messenger.util.*

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.dp
import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.util.concurrent.atomic.AtomicInteger
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class MessengerTest {
    @get:Rule val ui = createComposeRule()

    @Test fun openFetchRetryFocusAndSend(): Unit = with(ui) {
        val calls = AtomicInteger()
        val api = HttpServer.create(InetSocketAddress("127.0.0.1", 8788), 0)
        api.createContext("/history") { request ->
            request.use {
                val json = if (calls.incrementAndGet() == 1) """[{"id":42}]"""
                    else """[{"id":"old","text":"Earlier message","avatar":"../assets/mara.png"}]"""
                val bytes = json.toByteArray()
                it.sendResponseHeaders(200, bytes.size.toLong())
                it.responseBody.write(bytes)
            }
        }
        api.start()
        try {
            setContent { Box(Modifier.size(340.dp, 335.dp)) { Messenger() } }
            val open = onNodeWithContentDescription("Open Studio chat")
            open.assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)).assertHasClickAction()
            open.performClick()
            onNodeWithText("On my way.").assertIsDisplayed()
            assertEquals(0, calls.get())
            onNodeWithText("Earlier").performClick()
            waitUntil(10000) { onAllNodesWithText("The response does not match the declared JSON type.").fetchSemanticsNodes().isNotEmpty() }
            onNodeWithText("Earlier").performClick()
            waitUntil(10000) { onAllNodes(hasText("Earlier") and isNotEnabled()).fetchSemanticsNodes().isNotEmpty() }
            onNode(hasScrollToIndexAction()).performScrollToNode(hasText("Earlier message"))
            onNodeWithText("Earlier message").assertIsDisplayed()
            onNodeWithText("Pinned").performClick()
            onNodeWithText("Yes, I left it at the studio.").assertIsDisplayed()
            val input = onNode(hasSetTextAction())
            onNodeWithText("Compose").performClick()
            input.assertIsFocused()
            val oneLine = input.getUnclippedBoundsInRoot().let { it.bottom - it.top }
            input.performTextInput("A\nB\nC\nD")
            val fourLines = input.getUnclippedBoundsInRoot().let { it.bottom - it.top }
            assertTrue(fourLines > oneLine)
            input.performTextInput("\nE\nF")
            assertEquals(fourLines, input.getUnclippedBoundsInRoot().let { it.bottom - it.top })
            input.performTextReplacement("A new reply")
            onNodeWithText("Send").performClick()
            input.assertIsNotFocused()
            onNodeWithText("Send").assertIsNotEnabled()
            onNode(hasScrollToIndexAction()).performScrollToNode(hasText("A new reply"))
            onNodeWithText("A new reply").assertIsDisplayed()
        } finally { api.stop(0) }
    }

    @Test fun keyedViewportSurvivesPrependAndOnlyFollowsAtTheTail(): Unit = with(ui) {
        var items by mutableStateOf(emptyList<String>())
        var jump by mutableStateOf("")
        var revision by mutableIntStateOf(0)
        var height by mutableIntStateOf(180)
        setContent {
            TwAnchoredList(items, { it }, Modifier.width(280.dp).height(height.dp), true, true, jump, "center", revision.toDouble()) { _, id ->
                Box(Modifier.height(if (id.endsWith("0")) 66.dp else 31.dp)) { BasicText(id) }
            }
        }
        runOnIdle { items = (1..1000).map { "row-$it" } }
        onNodeWithText("row-1000").assertIsDisplayed()
        runOnIdle { items = items + "row-1001" }
        onNodeWithText("row-1001").assertIsDisplayed()
        runOnIdle { jump = "row-501" }
        fun y() = onNodeWithText("row-501").getUnclippedBoundsInRoot().top.value
        val at = y()
        assertTrue("center at $at", at in 70f..80f)
        runOnIdle { items = listOf("row-0", "row-extra") + items }
        assertEquals(at, y(), 1f)
        runOnIdle { items = items + "row-1002" }
        assertEquals(at, y(), 1f)
        onNode(hasScrollToIndexAction()).performScrollToIndex(0)
        runOnIdle { revision++ }
        assertEquals(at, y(), 1f)
        runOnIdle { jump = "row-1002" }
        onNodeWithText("row-1002").assertIsDisplayed()
        runOnIdle { height = 120 }
        onNodeWithText("row-1002").assertIsDisplayed()
    }

    @Test fun relativeWidthCapsLongContentAndLetsShortContentHug(): Unit = with(ui) {
        setContent {
            Column(Modifier.width(200.dp)) {
                Box(Modifier.twMaxWidth(0.5f).width(180.dp).height(12.dp).testTag("long"))
                Box(Modifier.twMaxWidth(0.5f).width(35.dp).height(12.dp).testTag("short"))
            }
        }
        onNodeWithTag("long").assertWidthIsEqualTo(100.dp)
        onNodeWithTag("short").assertWidthIsEqualTo(35.dp)
    }
}
