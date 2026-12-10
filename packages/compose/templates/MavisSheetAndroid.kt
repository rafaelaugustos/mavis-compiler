@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun MvSheet(open: Boolean, change: (Boolean) -> Unit, content: @Composable () -> Unit) {
    if (open && MvActive.current) ModalBottomSheet(onDismissRequest = { change(false) }) { content() }
}
