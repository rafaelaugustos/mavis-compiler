package mavis.generated

import androidx.compose.runtime.*
import java.io.File
import java.io.IOException
import java.security.GeneralSecurityException
import java.security.MessageDigest
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.serialization.json.*

/**
 * Saved values, one file each, shared by everything in the app that reads the same folder.
 * Files are written in order on one thread of their own, and each write takes the latest value
 * of its key, so a burst of changes is written once. A value waiting to be written is what a
 * read finds. The thread ends when nothing is left to write, after writing everything asked.
 * A secure value is sealed before it is written, with a key of the Android Keystore on Android.
 */
internal class MvStore(private val directory: File) {
    private val saved = HashMap<String, String>()
    private val pending = HashMap<String, String>()
    private val secrets = HashSet<String>()
    private val writer = ThreadPoolExecutor(0, 1, 1, TimeUnit.SECONDS, LinkedBlockingQueue())

    companion object {
        private val stores = HashMap<File, MvStore>()
        fun at(directory: File): MvStore =
            synchronized(stores) { stores.getOrPut(directory.absoluteFile) { MvStore(directory) } }
    }

    private fun file(key: String, sealed: Boolean = false): File {
        val digest = MessageDigest.getInstance("SHA-256").digest(key.toByteArray(Charsets.UTF_8))
        return File(directory, digest.joinToString("") { "%02x".format(it) } + if (sealed) ".sealed" else ".json")
    }
    fun <T> read(key: String, codec: MvCodec<T>, secure: Boolean = false, initial: () -> T): T {
        if (secure) synchronized(pending) { secrets.add(key) }
        val value = try {
            val text = synchronized(pending) { pending[key] }
                ?: if (secure) mvOpen(mvReadEntry(file(key, true))) else mvReadEntry(file(key))
            codec.decode(Json.parseToJsonElement(text))
        } catch (_: IOException) {
            initial()
        } catch (_: GeneralSecurityException) {
            // Sealed with a key this device no longer has, as after a restore from a backup.
            initial()
        } catch (_: RuntimeException) {
            // A corrupt entry or one written with a different model schema.
            initial()
        }
        val json = codec.encode(value).toString()
        synchronized(pending) { saved[key] = json }
        return value
    }
    fun save(key: String, json: String) {
        val isFirst = synchronized(pending) {
            if (saved[key] == json) return
            saved[key] = json
            pending.put(key, json) == null
        }
        if (!isFirst) return
        writer.execute {
            while (true) {
                val latest = synchronized(pending) { pending[key] } ?: break
                write(key, latest)
                val done = synchronized(pending) { (pending[key] === latest).also { if (it) pending.remove(key) } }
                if (done) break
            }
        }
    }
    /** Saves a value of a store, which lives as long as the app, whenever it changes. */
    fun <T> persist(key: String, codec: MvCodec<T>, value: () -> T) {
        CoroutineScope(Dispatchers.Default).launch {
            snapshotFlow { codec.encode(value()).toString() }.collect { save(key, it) }
        }
    }

    fun write(key: String, json: String): Boolean {
        val sealed = synchronized(pending) { key in secrets }
        return try {
            directory.mkdirs()
            if (sealed) mvWriteEntry(file(key, true), mvSeal(json)) else mvWriteEntry(file(key), json)
            true
        } catch (error: IOException) {
            System.err.println("Mavis Compiler could not persist $key: $error")
            false
        } catch (error: GeneralSecurityException) {
            System.err.println("Mavis Compiler could not seal $key: $error")
            false
        }
    }
}

/**
 * Saves a value whenever it changes, fields of its models included. It is encoded once per change
 * rather than on every composition, and written off the main thread. What is still unsaved when
 * the composable leaves is saved as it goes.
 */
@Composable
internal fun <T> MvPersist(store: MvStore, key: String, codec: MvCodec<T>, value: () -> T) {
    LaunchedEffect(store, key) {
        snapshotFlow { codec.encode(value()).toString() }.collect { store.save(key, it) }
    }
    DisposableEffect(store, key) {
        onDispose { store.save(key, codec.encode(value()).toString()) }
    }
}
