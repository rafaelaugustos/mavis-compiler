package typewing.generated

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import java.text.SimpleDateFormat
import java.util.*

internal object TwCivilDay {
    private val isoDay = Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")

    private fun formatter(zone: TimeZone = TimeZone.getTimeZone("UTC")) =
        SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).apply {
            calendar = GregorianCalendar(zone, Locale.ROOT).apply { gregorianChange = Date(Long.MIN_VALUE) }
            isLenient = false
        }

    fun format(millis: Long): String = formatter().format(Date(millis))
    fun parse(value: String): Long? {
        if (!isoDay.matches(value)) return null
        val date = try { formatter().parse(value) } catch (_: java.text.ParseException) { null }
        return date?.time?.takeIf { format(it) == value }
    }
    fun today(): Long = parse(formatter(TimeZone.getDefault()).format(Date()))!!
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun TwDatePicker(value: String, change: (String) -> Unit, label: String, modifier: Modifier) {
    var open by remember { mutableStateOf(false) }
    TextButton(onClick = { open = true }, modifier = modifier) { Text("$label  $value") }
    if (open && TwActive.current) {
        val state = rememberDatePickerState(initialSelectedDateMillis = TwCivilDay.parse(value) ?: TwCivilDay.today(), yearRange = 1..9999)
        DatePickerDialog(onDismissRequest = { open = false }, confirmButton = {
            TextButton(enabled = state.selectedDateMillis != null, onClick = {
                state.selectedDateMillis?.let { change(TwCivilDay.format(it)) }
                open = false
            }) { Text("Done") }
        }, dismissButton = { TextButton(onClick = { open = false }) { Text("Cancel") } }) {
            DatePicker(state = state)
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun TwSearch(value: String, change: (String) -> Unit, hint: String) {
    val focus = LocalFocusManager.current
    SearchBarDefaults.InputField(query = value, onQueryChange = change, onSearch = { focus.clearFocus() },
        expanded = false, onExpandedChange = {}, placeholder = { Text(hint) },
        modifier = Modifier.fillMaxWidth().semantics { contentDescription = hint },
        trailingIcon = if (value.isEmpty()) null else { { TextButton(onClick = { change("") }) { Text("Clear") } } })
}
