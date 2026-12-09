package typewing.generated

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.material/* material version */.*

@Composable
internal fun TwPicker(value: String, change: (String) -> Unit, options: List<String>, label: String, modifier: Modifier) {
    var expanded by remember { mutableStateOf(false) }
    Column(modifier.clickable(role = Role.Button) { expanded = true }.padding(8.dp)) {
        BasicText(label, style = TwTextStyle.current)
        BasicText(value, style = TwTextStyle.current.copy(color = TwAccent))
    }
    if (expanded && TwActive.current) Dialog(onDismissRequest = { expanded = false }) {
        Surface(shape = RoundedCornerShape(12.dp)) {
            Column(Modifier.padding(16.dp)) {
                Text(label, Modifier.semantics { heading() })
                LazyColumn(Modifier.selectableGroup()) {
                    items(options.size, key = { options[it] }) { index ->
                        val option = options[index]
                        Row(Modifier.fillMaxWidth().selectable(selected = value == option, role = Role.RadioButton) {
                            expanded = false
                            change(option)
                        }.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            RadioButton(selected = value == option, onClick = null)
                            Text(option, Modifier.padding(start = 12.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun TwAlert(open: Boolean, change: (Boolean) -> Unit, title: String, message: String,
                     confirmText: String, cancelText: String, confirm: () -> Unit) {
    if (open && TwActive.current) AlertDialog(
        onDismissRequest = { change(false) },
        title = { Text(title) },
        text = if (message.isEmpty()) null else { { Text(message) } },
        dismissButton = { TextButton(onClick = { change(false) }) { Text(cancelText) } },
        confirmButton = { TextButton(onClick = { change(false); confirm() }) { Text(confirmText) } },
    )
}
