package mavis.generated

import kotlinx.coroutines.channels.Channel

/** The links that open the app, kept until the screen it opens on takes them. */
internal object MvLinks {
    val opened = Channel<String>(Channel.UNLIMITED)

    fun open(url: String?) {
        if (url != null) opened.trySend(url)
    }
}
