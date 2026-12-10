package com.example.library

import com.example.library.designsystem.*
import com.example.library.ui.*
import com.example.library.util.*

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.dp
import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.nio.file.Files
import java.util.Base64
import java.util.TimeZone
import javax.imageio.ImageIO
import java.awt.image.BufferedImage
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalTestApi::class)
class LibraryTest {
    @get:Rule val ui = createComposeRule()

    @Test fun eachTabKeepsItsScreenAndScroll() = with(ui) {
        setContent { Library() }
        val list = onNode(hasScrollToIndexAction())
        list.performScrollToNode(hasText("Black Beauty"))
        onNodeWithText("Black Beauty").performClick()
        onNodeWithContentDescription("Book cover").assertIsDisplayed()
        onNodeWithText("Journal").performClick()
        onNodeWithText("Edit note").performClick()
        onNodeWithText("Save").assertIsNotEnabled()
        onNodeWithText("Save note").assertIsNotEnabled()
        val editor = onNodeWithContentDescription("Reading notes")
        editor.performTextInput("First line\nSecond line")
        onNodeWithText("Save").assertIsEnabled()
        onNodeWithText("Books").performClick()
        onNodeWithContentDescription("Book cover").assertIsDisplayed()
        onRoot().performKeyInput { pressKey(Key.Escape) }
        onNodeWithText("Black Beauty").assertIsDisplayed()
        val search = onNodeWithContentDescription("Search books")
        search.performTextReplacement("  DUNE ")
        onNodeWithText("Dune").assertIsDisplayed()
        onNodeWithText("Black Beauty").assertDoesNotExist()
        onNodeWithText("Journal").performClick()
        editor.assertTextContains("First line\nSecond line")
        onNodeWithText("Save note").performClick()
        onNodeWithText("Save").assertIsNotEnabled()
        onNodeWithText("Due date  2028-02-29").performClick()
        onNodeWithText("Cancel").performClick()
        onNodeWithText("Due date  2028-02-29").performClick()
        onNodeWithText("Done").performClick()
        onNodeWithText("Due date  2028-02-29").assertIsDisplayed()
        onNodeWithText("Back").performClick()
        onNodeWithText("First line\nSecond line").assertIsDisplayed()
        onNodeWithText("Books").performClick()
        onNodeWithText("Dune").assertIsDisplayed()
        onNodeWithText("Clear").performClick()
        onNodeWithText("Foundation").assertIsDisplayed()
        Unit
    }

    @Test fun dateStringsKeepTheSameDayAcrossTimeZones() {
        val original = TimeZone.getDefault()
        try {
            for (zone in listOf("America/Los_Angeles", "Pacific/Kiritimati")) {
                TimeZone.setDefault(TimeZone.getTimeZone(zone))
                assertEquals(0L, TwCivilDay.parse("1970-01-01"))
                assertEquals("2028-02-29", TwCivilDay.format(TwCivilDay.parse("2028-02-29")!!))
                assertNull(TwCivilDay.parse("2027-02-29"))
                assertNull(TwCivilDay.parse("2028-2-29"))
                assertNull(TwCivilDay.parse("10000-01-01"))
                assertNull(TwCivilDay.parse("0000-01-01"))
            }
        } finally { TimeZone.setDefault(original) }
    }

    @Test fun rendersFileNetworkAndDataImagesAndClearsFailedLoads() = with(ui) {
        val png = Files.createTempFile("typewing-picture", ".png")
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        try {
            val sample = BufferedImage(3, 3, BufferedImage.TYPE_INT_RGB)
            for (x in 0..2) for (y in 0..2) sample.setRGB(x, y, 0xff0000)
            ImageIO.write(sample, "png", png.toFile())
            val bytes = Files.readAllBytes(png)
            server.createContext("/cover") { request ->
                request.sendResponseHeaders(200, bytes.size.toLong())
                request.responseBody.use { it.write(bytes) }
            }
            server.start()
            val source = mutableStateOf(png.toUri().toString())
            setContent {
                Box(Modifier.size(32.dp).background(Color.Blue)) {
                    TwPicture(source.value, false, "Sample", false, Modifier.size(32.dp))
                }
            }
            fun pixelIs(red: Boolean) = waitUntil(10_000) {
                val pixels = onNodeWithContentDescription("Sample").captureToImage().toPixelMap()
                val center = pixels[pixels.width / 2, pixels.height / 2]
                if (red) center.red > 0.9f && center.blue < 0.1f else center.blue > 0.9f
            }
            pixelIs(true)
            for (uri in listOf("http://127.0.0.1:${server.address.port}/cover",
                    "data:image/png;base64," + Base64.getEncoder().encodeToString(bytes))) {
                runOnIdle { source.value = "file:///missing-typewing-cover.png" }
                pixelIs(false)
                runOnIdle { source.value = uri }
                pixelIs(true)
            }
        } finally {
            server.stop(0)
            Files.deleteIfExists(png)
        }
        Unit
    }
}
