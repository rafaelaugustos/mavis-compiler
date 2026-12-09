@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun TwSheet(open: Boolean, change: (Boolean) -> Unit, content: @Composable () -> Unit) {
    if (open) ModalBottomSheet(onDismissRequest = { change(false) }) { content() }
}
