package com.example.expenses.designsystem

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.*
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

internal val TwActive = compositionLocalOf { true }
internal val TwAccent = Color(0xFF2563A8)
internal val TwTextStyle = compositionLocalOf { TextStyle(color = Color(0xFF191B20), fontSize = 16.sp) }

@Composable
internal fun TwButton(text: String, modifier: Modifier, style: TextStyle, enabled: Boolean = true, onClick: () -> Unit) {
    Box(modifier.alpha(if (enabled) 1f else 0.38f).clickable(enabled = enabled, role = Role.Button, onClick = onClick).heightIn(min = 44.dp).padding(horizontal = 8.dp), contentAlignment = Alignment.Center) {
        BasicText(text, style = style)
    }
}

@Composable
internal fun TwInput(value: String, onValueChange: (String) -> Unit, hint: String, modifier: Modifier, style: TextStyle, multiline: Boolean = false, minLines: Int = if (multiline) 3 else 1, maxLines: Int = if (multiline) Int.MAX_VALUE else 1) {
    BasicTextField(
        value = value, onValueChange = onValueChange, singleLine = !multiline, minLines = minLines, maxLines = maxLines, textStyle = style,
        cursorBrush = SolidColor(TwAccent),
        modifier = modifier.heightIn(min = 44.dp).semantics { if (hint.isNotEmpty()) contentDescription = hint },
        decorationBox = { field ->
            Box(contentAlignment = if (multiline) Alignment.TopStart else Alignment.CenterStart) {
                if (value.isEmpty()) BasicText(hint, style = style.copy(color = Color.DarkGray))
                field()
            }
        }
    )
}

@Composable
internal fun TwToggle(on: Boolean, onChange: (Boolean) -> Unit, modifier: Modifier) {
    Box(modifier.toggleable(value = on, role = Role.Switch, onValueChange = onChange).heightIn(min = 44.dp), contentAlignment = Alignment.Center) {
        Box(
            Modifier.size(44.dp, 26.dp).background(if (on) TwAccent else Color.Gray, CircleShape).padding(3.dp),
            contentAlignment = if (on) Alignment.CenterEnd else Alignment.CenterStart
        ) { Spacer(Modifier.size(20.dp).background(Color.White, CircleShape)) }
    }
}

// Vector outlines in a 24-unit square keep icon names portable across the two Compose hosts.
private val symbols = mapOf(
    "add" to "M10.5,3h3v7.5H21v3h-7.5V21h-3v-7.5H3v-3h7.5z",
    "close" to "M5,3l7,7 7,-7 2,2 -7,7 7,7 -2,2 -7,-7 -7,7 -2,-2 7,-7 -7,-7z",
    "edit" to "M3,17.5V21h3.5l12,-12 -3.5,-3.5z M16.5,4l2,-2 3.5,3.5 -2,2z",
    "bookmark" to "M5,3h14v18l-7,-4 -7,4z",
    "star" to "M12,2l3.1,6.3 6.9,1 -5,4.9 1.2,6.8 -6.2,-3.2 -6.2,3.2 1.2,-6.8 -5,-4.9 6.9,-1z",
    "circle" to "M12,2a10,10 0,1 1,0 20a10,10 0,1 1,0 -20z M12,4a8,8 0,1 0,0 16a8,8 0,1 0,0 -16z",
    "check-circle" to "M12,2a10,10 0,1 1,0 20a10,10 0,1 1,0 -20z M10,16.8l8,-8 -1.6,-1.6 -6.4,6.4 -2.9,-2.9 -1.6,1.6z",
)

@Composable
internal fun TwIcon(name: String, modifier: Modifier, tint: Color, description: String?) {
    val path = remember(name) { PathParser().parsePathString(symbols.getValue(name)).toPath() }
    Canvas(modifier.semantics { if (description != null) contentDescription = description }) {
        val factor = size.minDimension / 24f
        withTransform({
            translate((size.width - size.minDimension) / 2f, (size.height - size.minDimension) / 2f)
            scale(factor, factor, Offset.Zero)
        }) { drawPath(path, tint) }
    }
}

@Composable
internal fun TwAction(label: String, icon: String?, onClick: () -> Unit) = TwAction(label, icon, true, onClick)

@Composable
internal fun TwAction(label: String, icon: String?, enabled: Boolean, onClick: () -> Unit) {
    if (icon == null || !symbols.containsKey(icon)) {
        TwButton(label, Modifier, TwTextStyle.current.copy(color = TwAccent), enabled, onClick)
    } else {
        Box(Modifier.size(48.dp).alpha(if (enabled) 1f else 0.38f).clickable(enabled = enabled, role = Role.Button, onClick = onClick).semantics { contentDescription = label }, contentAlignment = Alignment.Center) {
            TwIcon(icon, Modifier.size(24.dp), TwAccent, null)
        }
    }
}
