@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun TwSheet(open: Boolean, change: (Boolean) -> Unit, content: @Composable () -> Unit) {
    if (open && TwActive.current) ModalBottomSheet(onDismissRequest = { change(false) }) { content() }
}
