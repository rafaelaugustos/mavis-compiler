package mavis.generated

import androidx.compose.runtime.*
import kotlinx.coroutines.*
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import java.util.concurrent.TimeUnit

private val socketClient = OkHttpClient.Builder().pingInterval(30, TimeUnit.SECONDS).build()

private class MvSocketConnection(var trigger: Double) {
    var socket: WebSocket? = null
    var opened = false
}

/**
 * A WebSocket that a screen keeps open while it shows, and opens again after it closes, a second
 * later at first and up to half a minute later as it keeps failing.
 */
@Composable
internal fun MvSocket(
    url: String,
    headers: Map<String, String> = emptyMap(),
    sending: String? = null,
    trigger: Double = 0.0,
    open: () -> Unit,
    message: (String) -> Unit,
    close: () -> Unit,
    error: (String) -> Unit,
) {
    val connection = remember { MvSocketConnection(trigger) }
    val latestHeaders by rememberUpdatedState(headers)
    val latestSending by rememberUpdatedState(sending)
    val latestOpen by rememberUpdatedState(open)
    val latestMessage by rememberUpdatedState(message)
    val latestClose by rememberUpdatedState(close)
    val latestError by rememberUpdatedState(error)
    LaunchedEffect(url) {
        var wait = 1_000L
        while (isActive) {
            val request = try {
                Request.Builder().url(url).apply { latestHeaders.forEach { (name, value) -> header(name, value) } }.build()
            } catch (_: IllegalArgumentException) {
                latestError("$url is not a ws:// or wss:// URL")
                return@LaunchedEffect
            }
            val ended = CompletableDeferred<String?>()
            val scope = this
            val socket = socketClient.newWebSocket(request, object : WebSocketListener() {
                override fun onOpen(webSocket: WebSocket, response: Response) {
                    scope.launch {
                        connection.opened = true
                        latestOpen()
                    }
                }

                override fun onMessage(webSocket: WebSocket, text: String) {
                    scope.launch { latestMessage(text) }
                }

                override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
                    scope.launch { latestMessage(bytes.utf8()) }
                }

                override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                    webSocket.close(1000, null)
                }

                override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                    ended.complete(null)
                }

                override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                    ended.complete(t.message ?: "The socket failed")
                }
            })
            connection.socket = socket
            val failure = try {
                ended.await()
            } finally {
                connection.socket = null
                if (!isActive) socket.close(1001, null)
            }
            val wasOpen = connection.opened
            connection.opened = false
            if (failure != null) latestError(failure)
            if (wasOpen) {
                wait = 1_000L
                latestClose()
            }
            delay(wait)
            wait = minOf(wait * 2, 30_000L)
        }
    }
    LaunchedEffect(trigger) {
        if (trigger == connection.trigger) return@LaunchedEffect
        connection.trigger = trigger
        val text = latestSending ?: return@LaunchedEffect
        val socket = connection.socket
        if (socket == null || !connection.opened || !socket.send(text)) latestError("The socket is not open")
    }
}
