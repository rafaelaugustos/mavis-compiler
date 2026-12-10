package mavis.generated

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableDoubleStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier

/** The width of the window the app shows, kept by the view at its root. */
object MvWindow {
    var width by mutableDoubleStateOf(0.0)
}

/** The width of the window, in dp: a view that reads it shows again as it changes. */
fun windowWidth(): Double = MvWindow.width

/** Measures the root of the app as the window changes, as a turned tablet or a split screen. */
@Composable
fun MvMeasured(content: @Composable () -> Unit) {
    BoxWithConstraints(Modifier.fillMaxSize()) {
        val width = maxWidth.value.toDouble()
        if (MvWindow.width != width) MvWindow.width = width
        content()
    }
}
