package typewing.generated

import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.lazy.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp

private data class Tail<K>(val key: K?, val height: Int, val near: Boolean)

private suspend fun LazyListState.align(index: Int, alignment: String) {
    // Snapshot observers may fire during placement. Scroll after that layout pass.
    withFrameNanos { }
    scrollToItem(index)
    val info = layoutInfo
    val item = info.visibleItemsInfo.firstOrNull { it.index == index } ?: return
    val room = info.viewportEndOffset - info.viewportStartOffset - item.size
    val start = info.viewportStartOffset + when (alignment) {
        "end" -> room
        "center" -> room / 2
        else -> 0
    }
    scrollBy((item.offset - start).toFloat())
}

@Composable
internal fun <T, K : Any> TwAnchoredList(items: List<T>, id: (T) -> K, modifier: Modifier,
    initialEnd: Boolean, followEnd: Boolean, target: K?, alignment: String, trigger: Double,
    row: @Composable (Int, T) -> Unit) {
    val state = rememberLazyListState()
    val threshold = with(LocalDensity.current) { 24.dp.roundToPx() }
    var prior by remember { mutableStateOf<Tail<K>?>(null) }
    val last = items.lastOrNull()?.let(id)
    val command = target to trigger
    var previousCommand by remember { mutableStateOf<Pair<K?, Double>?>(null) }

    LazyColumn(modifier, state = state) {
        itemsIndexed(items, key = { _, item -> id(item) }) { index, item -> row(index, item) }
    }
    // Read the visible key and offsets from the same layout pass. A prepend leaves the
    // native stable-key anchor alone. An append consults the previous layout's tail.
    LaunchedEffect(last, command) {
        val before = prior
        if (last == null) { prior = null; previousCommand = null; return@LaunchedEffect }
        val jump = if (target != null && (before == null || command != previousCommand))
            items.indexOfFirst { id(it) == target } else -1
        previousCommand = command
        if (jump >= 0) state.align(jump, alignment)
        else if ((before == null && initialEnd) || (before != null && before.key != last && before.near && followEnd))
            state.align(items.lastIndex, "end")
        snapshotFlow {
            val info = state.layoutInfo
            val tail = info.visibleItemsInfo.lastOrNull()
            Tail(last, info.viewportSize.height, tail?.key == last && tail.offset + tail.size <= info.viewportEndOffset + threshold)
        }.collect { next ->
            val old = prior
            prior = next
            if (followEnd && old?.key == last && old.near && old.height != next.height && !next.near)
                state.align(items.lastIndex, "end")
        }
    }
}
