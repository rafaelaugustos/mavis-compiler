package com.example.catalog

import com.example.catalog.data.*
import com.example.catalog.designsystem.*
import com.example.catalog.ui.*
import com.example.catalog.util.*

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.net.URLDecoder
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import kotlinx.serialization.json.*
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class CatalogTest {
    @get:Rule val ui = createComposeRule()

    @Test fun loadSearchRefreshNavigateAndEdit() = with(ui) {
        val methods = CopyOnWriteArrayList<String>()
        val queries = CopyOnWriteArrayList<String>()
        val book = java.util.concurrent.atomic.AtomicReference("Kindred")
        val invalid = AtomicBoolean(true)
        val slow = CountDownLatch(1)
        val release = CountDownLatch(1)
        val pool = Executors.newCachedThreadPool()
        val api = HttpServer.create(InetSocketAddress("127.0.0.1", 8787), 0)
        api.executor = pool
        api.createContext("/books") { exchange ->
            exchange.use {
                val method = it.requestMethod
                methods.add(method)
                var status = 200
                val body = when (method) {
                    "POST", "PATCH" -> {
                        val title = Json.parseToJsonElement(it.requestBody.bufferedReader().readText()).jsonObject.getValue("title").jsonPrimitive.content
                        if (title.isEmpty()) {
                            status = 422
                            """{"message":"Check fields","errors":{"title":["Required"]}}"""
                        } else { book.set(title); status = if (method == "POST") 201 else 204; "" }
                    }
                    "DELETE" -> { book.set(""); status = 204; "" }
                    else -> {
                        val query = URLDecoder.decode(it.requestURI.rawQuery.orEmpty().removePrefix("q="), "UTF-8")
                        queries.add(query)
                        if (query == "slow") { slow.countDown(); release.await(8, TimeUnit.SECONDS) }
                        when {
                            invalid.getAndSet(false) -> """[{"id":"1","title":"Bad","price":"Infinity"}]"""
                            book.get().isEmpty() -> "[]"
                            else -> buildJsonArray { add(buildJsonObject {
                                put("id", "1"); put("title", if (query.isEmpty()) book.get() else query); put("price", 8.75)
                            }) }.toString()
                        }
                    }
                }
                val bytes = body.toByteArray()
                it.responseHeaders.set("Content-Type", "application/json")
                it.sendResponseHeaders(status, if (status == 204) -1 else bytes.size.toLong())
                if (status != 204) it.responseBody.write(bytes)
            }
        }
        api.start()
        fun visible(text: String) = waitUntil(8_000) { onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
        try {
            setContent { Catalog() }
            visible("The response does not match the declared JSON type.")
            onNodeWithText("Try again").performClick()
            visible("Kindred")
            onNodeWithText("Kindred").performClick()
            onNodeWithText("Back").performClick()
            visible("Kindred")
            assertEquals(listOf("GET", "GET"), methods.toList())
            val search = onNodeWithContentDescription("Search books")
            search.performTextReplacement("slow")
            waitUntil(8_000) { slow.count == 0L }
            onNodeWithText("Loading books").assertExists()
            search.performTextReplacement("A+B & café")
            val latestRow = hasText("A+B & café") and hasClickAction() and !hasSetTextAction()
            waitUntil(8_000) { onAllNodes(latestRow).fetchSemanticsNodes().isNotEmpty() }
            release.countDown()
            waitUntil(8_000) { "A+B & café" in queries }
            onNodeWithText("slow").assertDoesNotExist()
            search.performTextClearance()
            visible("Kindred")
            val count = queries.size
            onNode(hasScrollAction() and !hasSetTextAction()).performTouchInput {
                swipeDown(startY = 4f, endY = height * 0.9f, durationMillis = 380)
            }
            waitUntil(8_000) { queries.size > count }
            onNodeWithText("Create").performClick()
            visible("Required")
            onNodeWithText("Check fields").assertExists()
            val input = onNode(hasSetTextAction() and hasText("Title"))
            input.performTextReplacement("Parable")
            input.performImeAction()
            visible("Parable")
            onNodeWithText("Required").assertDoesNotExist()
            onNodeWithText("Parable").performClick()
            input.performTextReplacement("Parable of the Sower")
            onNodeWithText("Save").performClick()
            waitUntil(8_000) { "PATCH" in methods && onAllNodesWithText("Back").fetchSemanticsNodes().isEmpty() }
            visible("Parable of the Sower")
            onNodeWithText("Parable of the Sower").performClick()
            onNodeWithText("Delete").performClick()
            waitUntil(8_000) { methods.lastOrNull() == "GET" && "DELETE" in methods }
            waitUntil(8_000) { onAllNodesWithText("Parable of the Sower").fetchSemanticsNodes().isEmpty() }
            assertEquals(listOf("POST","POST","PATCH","DELETE"), methods.filter { it != "GET" })
        } finally { release.countDown(); api.stop(0); pool.shutdownNow() }
        Unit
    }
}
