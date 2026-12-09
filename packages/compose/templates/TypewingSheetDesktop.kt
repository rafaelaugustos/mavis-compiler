@Composable
internal fun TwSheet(open: Boolean, change: (Boolean) -> Unit, content: @Composable () -> Unit) {
    if (open && TwActive.current) Dialog(onDismissRequest = { change(false) }) {
        Surface(shape = RoundedCornerShape(12.dp)) {
            Box(Modifier.widthIn(max = 560.dp).heightIn(max = 600.dp)) { content() }
        }
    }
}
