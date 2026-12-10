package mavis.generated

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import java.io.File
import java.io.IOException
import java.net.URI
import java.net.URLConnection
import java.security.MessageDigest
import kotlinx.coroutines.*
import kotlinx.serialization.json.*
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.Response
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

private val client = OkHttpClient.Builder().retryOnConnectionFailure(false).build()
private val media = "application/json; charset=utf-8".toMediaType()
private data class Reply(val status: Int, val text: String)

private suspend fun exchange(request: Request): Reply = suspendCancellableCoroutine { result ->
    val call = client.newCall(request)
    result.invokeOnCancellation { call.cancel() }
    call.enqueue(object : Callback {
        override fun onFailure(call: Call, e: IOException) { result.resumeWithException(e) }
        override fun onResponse(call: Call, response: Response) {
            try {
                result.resume(response.use { Reply(it.code, it.body?.string().orEmpty()) })
            } catch (e: IOException) { result.resumeWithException(e) }
        }
    })
}

/**
 * The last answers of offline requests, each in a file named after the request, headers included,
 * so that one session never answers with another's. MainActivity, or main on a desktop, says where.
 */
internal object MvOffline {
    @Volatile var directory: File? = null

    private fun file(request: Request): File? {
        val folder = directory ?: return null
        val name = (listOf(request.url.toString()) + request.headers.map { (key, value) -> "$key: $value" }.sorted())
            .joinToString("\n")
        val digest = MessageDigest.getInstance("SHA-256").digest(name.toByteArray(Charsets.UTF_8))
        return File(folder, digest.joinToString("") { "%02x".format(it) } + ".json")
    }

    internal fun keep(request: Request, text: String) {
        val file = file(request) ?: return
        try {
            file.parentFile?.mkdirs()
            val temp = File(file.parentFile, file.name + ".tmp")
            temp.writeText(text, Charsets.UTF_8)
            if (!temp.renameTo(file)) temp.delete()
        } catch (_: IOException) {}
    }

    internal fun kept(request: Request): String? =
        try { file(request)?.takeIf { it.isFile }?.readText(Charsets.UTF_8) } catch (_: IOException) { null }
}

/** The user's folder for caches: Library/Caches on a Mac, local app data on Windows, XDG_CACHE_HOME elsewhere. */
internal fun mvUserCache(app: String): File {
    val home = File(System.getProperty("user.home"))
    val os = System.getProperty("os.name")
    val base = when {
        os.startsWith("Mac") -> File(home, "Library/Caches")
        os.startsWith("Windows") -> System.getenv("LOCALAPPDATA")?.let(::File) ?: File(home, "AppData/Local")
        else -> System.getenv("XDG_CACHE_HOME")?.let(::File) ?: File(home, ".cache")
    }
    return File(File(base, app), "Mavis HTTP")
}

/**
 * A body with files is multipart: each field of the JSON body is a field of its own, a text as it
 * is and any other value as JSON, and each file is sent under the name of its field.
 */
private fun mvMultipart(body: String?, files: Map<String, String>): RequestBody {
    val form = MultipartBody.Builder().setType(MultipartBody.FORM)
    val fields = body?.let { Json.parseToJsonElement(it) as? JsonObject } ?: JsonObject(emptyMap())
    for ((name, value) in fields.entries.sortedBy { it.key }) {
        if (value is JsonNull) continue
        val text = if (value is JsonPrimitive && value.isString) value.content else value.toString()
        form.addFormDataPart(name, text)
    }
    for ((name, address) in files) {
        val file = runCatching { File(URI(address)) }.getOrNull()?.takeIf { it.isFile }
            ?: throw Exception("$address is not the file: URL of a file")
        val type = URLConnection.guessContentTypeFromName(file.name) ?: "application/octet-stream"
        form.addFormDataPart(name, file.name, file.asRequestBody(type.toMediaType()))
    }
    return form.build()
}

internal suspend fun mvFetch(method: String, url: String, query: String?, body: String?,
                             headers: Map<String, String> = emptyMap(), files: Map<String, String> = emptyMap(),
                             offline: Boolean = false): String {
    val endpoint = url.toHttpUrl()
    val target = if (query == null) endpoint else endpoint.newBuilder().setQueryParameter("q", query).build()
    val payload = if (files.isEmpty()) body?.toRequestBody(media)
        else withContext(Dispatchers.IO) { mvMultipart(body, files) }
    val request = Request.Builder().url(target).header("Accept", "application/json")
        .apply { headers.forEach { (name, value) -> header(name, value) } }
        .method(method, payload).build()
    val reply = try {
        exchange(request)
    } catch (failure: IOException) {
        if (offline) withContext(Dispatchers.IO) { MvOffline.kept(request) }?.let { return it }
        throw failure
    }
    if (reply.status !in 200..299) {
        val problem = runCatching { Json.parseToJsonElement(reply.text) as? JsonObject }.getOrNull()
        val message = (problem?.get("message") as? JsonPrimitive)?.takeIf { it.isString }?.content
        throw Exception(message ?: "HTTP ${reply.status}")
    }
    if (offline) withContext(Dispatchers.IO) { MvOffline.keep(request, reply.text) }
    return reply.text
}

internal inline fun <T> mvDecode(text: String, decode: (JsonElement) -> T): T =
    try { decode(Json.parseToJsonElement(text)) }
    catch (_: RuntimeException) { throw Exception("The response does not match the declared JSON type.") }

internal class MvRequestOwner(private val scope: CoroutineScope) {
    private var key: Triple<String?, String?, Double>? = null
    private var generation = 0L
    private var job: Job? = null
    var busy by mutableStateOf(false)
        private set
    var refresh: () -> Unit = {}
        private set

    fun observe(method: String, url: String, query: String?, trigger: Double, body: () -> String?,
                receive: (String) -> Unit, start: () -> Unit, success: () -> Unit,
                fieldError: (String, String) -> Unit, error: (String) -> Unit,
                headers: Map<String, String> = emptyMap()) {
        val next = Triple(if (method == "GET") url else null, query, trigger)
        val launch = { send(method, url, query, body, receive, start, success, fieldError, error, headers) }
        refresh = launch
        if (key != next) {
            val initial = key == null
            key = next
            if (method == "GET" || !initial) launch()
        }
    }

    fun send(method: String, url: String, query: String?, body: () -> String?,
             receive: (String) -> Unit, start: () -> Unit, success: () -> Unit,
             fieldError: (String, String) -> Unit, error: (String) -> Unit,
             headers: Map<String, String> = emptyMap()) {
        val issued = ++generation
        job?.cancel()
        busy = true
        start()
        if (generation != issued) return
        job = scope.launch(start = CoroutineStart.UNDISPATCHED) {
            try {
                val payload = body()?.toRequestBody(media)
                val endpoint = url.toHttpUrl()
                val target = if (query == null) endpoint else endpoint.newBuilder().setQueryParameter("q", query).build()
                val request = Request.Builder().url(target).header("Accept", "application/json")
                    .apply { headers.forEach { (name, value) -> header(name, value) } }
                    .method(method, payload).build()
                val reply = exchange(request)
                if (generation != issued) return@launch
                if (reply.status !in 200..299) {
                    val problem = runCatching { Json.parseToJsonElement(reply.text) as? JsonObject }.getOrNull()
                    val fields = problem?.get("errors") as? JsonObject
                    fields?.toSortedMap()?.forEach { (field, issue) ->
                        if (generation != issued) return@launch
                        val first = if (issue is JsonArray) issue.firstOrNull() else issue
                        (first as? JsonPrimitive)?.takeIf { it.isString }?.let { fieldError(field, it.content) }
                    }
                    val message = (problem?.get("message") as? JsonPrimitive)?.takeIf { it.isString }?.content
                    if (generation != issued) return@launch
                    error(message ?: "HTTP ${reply.status}")
                } else {
                    try { receive(reply.text) }
                    catch (_: RuntimeException) { error("The response does not match the declared JSON type."); return@launch }
                    if (generation == issued) success()
                }
            } catch (cancel: CancellationException) { throw cancel }
            catch (e: Exception) { if (generation == issued) error(e.message ?: "Request failed") }
            finally { if (generation == issued) busy = false }
        }
    }
}

@Composable
internal fun MvRequest(method: String, url: String, query: String?, trigger: Double, body: () -> String?,
                       receive: (String) -> Unit, start: () -> Unit, success: () -> Unit,
                       fieldError: (String, String) -> Unit, error: (String) -> Unit,
                       headers: Map<String, String> = emptyMap()): MvRequestOwner {
    val scope = rememberCoroutineScope()
    val owner = remember { MvRequestOwner(scope) }
    SideEffect { owner.observe(method, url, query, trigger, body, receive, start, success, fieldError, error, headers) }
    return owner
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun MvRefresh(owner: MvRequestOwner, content: @Composable () -> Unit) {
    PullToRefreshBox(isRefreshing = owner.busy, onRefresh = { owner.refresh() }, modifier = Modifier.fillMaxSize()) { content() }
}
