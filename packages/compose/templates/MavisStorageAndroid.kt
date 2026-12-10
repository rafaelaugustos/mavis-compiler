package mavis.generated

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.AtomicFile
import android.util.Base64
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Where the app keeps its files, which MainActivity sets, for the stores that live as long as the app. */
internal object MvFiles {
    @Volatile var directory: File? = null
}

internal fun mvAppStore(): MvStore =
    MvStore.at(File(checkNotNull(MvFiles.directory) { "MainActivity sets MvFiles.directory" }, "mavis"))

@Composable
internal fun mvStore(): MvStore {
    val context = LocalContext.current.applicationContext
    return remember(context) {
        if (MvFiles.directory == null) MvFiles.directory = context.filesDir
        MvStore.at(File(context.filesDir, "mavis"))
    }
}

private const val MV_SEAL_ALIAS = "mavis.storage"

/** The app's AES key in the Android Keystore, made the first time, which never leaves the device. */
private fun mvSealKey(): SecretKey = synchronized(MV_SEAL_ALIAS) {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (store.getEntry(MV_SEAL_ALIAS, null) as? KeyStore.SecretKeyEntry)?.secretKey ?: run {
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(MV_SEAL_ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        generator.generateKey()
    }
}

/** AES/GCM: the 12 bytes of the nonce, then the sealed text and its tag, in Base64. */
internal fun mvSeal(text: String): String {
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE, mvSealKey())
    return Base64.encodeToString(cipher.iv + cipher.doFinal(text.toByteArray(Charsets.UTF_8)), Base64.NO_WRAP)
}

internal fun mvOpen(sealed: String): String {
    val bytes = Base64.decode(sealed, Base64.NO_WRAP)
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE, mvSealKey(), GCMParameterSpec(128, bytes, 0, 12))
    return String(cipher.doFinal(bytes, 12, bytes.size - 12), Charsets.UTF_8)
}

internal fun mvReadEntry(file: File) = AtomicFile(file).openRead().bufferedReader(Charsets.UTF_8).use { it.readText() }

internal fun mvWriteEntry(file: File, json: String) {
    val atomic = AtomicFile(file)
    val stream = atomic.startWrite()
    try {
        stream.write(json.toByteArray(Charsets.UTF_8))
        atomic.finishWrite(stream)
    } catch (error: Throwable) {
        atomic.failWrite(stream)
        throw error
    }
}
