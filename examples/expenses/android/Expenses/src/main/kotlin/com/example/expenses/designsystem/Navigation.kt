package com.example.expenses.designsystem

import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.input.key.*
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics

@Composable
internal fun <ID : Any> TwNavigation(
    path: List<ID>,
    onChange: (List<ID>) -> Unit,
    modifier: Modifier,
    root: @Composable () -> Unit,
    destination: @Composable (ID, () -> Unit) -> Unit,
) {
    val goBack = { if (path.isNotEmpty()) onChange(path.dropLast(1)) }
    val active = TwActive.current
    androidx.activity.compose.BackHandler(active && path.isNotEmpty(), goBack)
    val focus = remember { FocusRequester() }
    LaunchedEffect(active, path) { if (active && path.isNotEmpty()) focus.requestFocus() }
    Layout(
        modifier = modifier.onPreviewKeyEvent {
            if (active && path.isNotEmpty() && it.key == Key.Escape && it.type == KeyEventType.KeyDown) {
                goBack()
                true
            } else false
        }.focusRequester(focus).focusable(),
        content = {
            // Retain local state and scroll positions below the visible screen.
            Box(if (path.isEmpty()) Modifier else Modifier.clearAndSetSemantics {}) { CompositionLocalProvider(TwActive provides (active && path.isEmpty())) { root() } }
            path.forEachIndexed { index, id ->
                key(path.take(index + 1)) {
                    Box(if (index == path.lastIndex) Modifier else Modifier.clearAndSetSemantics {}) {
                        CompositionLocalProvider(TwActive provides (active && index == path.lastIndex)) { destination(id, goBack) }
                    }
                }
            }
        },
    ) { entries, constraints ->
        val visible = entries.last().measure(constraints)
        layout(visible.width, visible.height) { visible.placeRelative(0, 0) }
    }
}
