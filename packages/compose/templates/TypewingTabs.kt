package typewing.generated

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.dp

internal data class TwTab(val id: String, val title: String, val icon: String?)

@Composable
internal fun TwTabs(tabs: List<TwTab>, selection: String?, change: ((String) -> Unit)?, modifier: Modifier, screen: @Composable (String) -> Unit) {
    var local by rememberSaveable { mutableStateOf(tabs.first().id) }
    val current = tabs.firstOrNull { it.id == (selection ?: local) }?.id ?: tabs.first().id
    val visited = remember { mutableStateListOf<String>() }
    SideEffect { if (current !in visited) visited.add(current) }
    val parentActive = TwActive.current
    /* tab bar */(tabs, current, { id -> if (change == null) local = id else change(id) }, modifier) { bodyModifier ->
        // Keep the visited compositions, including their navigation and lazy-list state.
        Layout(modifier = bodyModifier, content = {
            for (tab in tabs) if (tab.id == current || tab.id in visited) key(tab.id) {
                val active = tab.id == current
                Box(Modifier.layoutId(tab.id).then(if (active) Modifier else Modifier.clearAndSetSemantics {})) {
                    CompositionLocalProvider(TwActive provides (parentActive && active)) { screen(tab.id) }
                }
            }
        }) { entries, constraints ->
            val visible = entries.first { it.layoutId == current }.measure(constraints)
            layout(visible.width, visible.height) { visible.placeRelative(0, 0) }
        }
    }
}

@Composable
private fun BottomTabs(tabs: List<TwTab>, current: String, select: (String) -> Unit, modifier: Modifier, body: @Composable (Modifier) -> Unit) {
    Column(modifier.fillMaxSize()) {
        body(Modifier.weight(1f).fillMaxWidth())
        NavigationBar {
            for (tab in tabs) NavigationBarItem(selected = tab.id == current, onClick = { select(tab.id) },
                icon = { if (tab.icon != null) TwIcon(tab.icon, Modifier.size(24.dp), TwAccent, null) else Text(tab.title) },
                label = if (tab.icon == null) null else { { Text(tab.title) } })
        }
    }
}

@Composable
private fun TopTabs(tabs: List<TwTab>, current: String, select: (String) -> Unit, modifier: Modifier, body: @Composable (Modifier) -> Unit) {
    Column(modifier.fillMaxSize()) {
        PrimaryTabRow(selectedTabIndex = tabs.indexOfFirst { it.id == current }) {
            for (tab in tabs) Tab(selected = tab.id == current, onClick = { select(tab.id) },
                text = { Text(tab.title) }, icon = tab.icon?.let { name -> { TwIcon(name, Modifier.size(20.dp), TwAccent, null) } })
        }
        body(Modifier.weight(1f).fillMaxWidth())
    }
}
