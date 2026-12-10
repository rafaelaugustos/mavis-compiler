package mavis.generated

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.MimeTypeMap
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContract
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID
import kotlin.coroutines.resume

private fun mvPhotoFile(extension: String): File? {
    val activity = MvPermissions.activity ?: return null
    val folder = File(activity.cacheDir, "mavis-photos").apply { mkdirs() }
    return File(folder, "${UUID.randomUUID()}.$extension")
}

private suspend fun <I, O> mvResult(contract: ActivityResultContract<I, O>, input: I): O? {
    val activity = MvPermissions.activity ?: return null
    return suspendCancellableCoroutine { continuation ->
        var launcher: ActivityResultLauncher<I>? = null
        launcher = activity.activityResultRegistry.register("mv-photo-${MvPermissions.asked++}", contract) { result ->
            launcher?.unregister()
            if (continuation.isActive) continuation.resume(result)
        }
        launcher.launch(input)
        continuation.invokeOnCancellation { launcher.unregister() }
    }
}

/** Lets the person choose a photo from their library, and gives the file URL of a copy of it. */
suspend fun pickPhoto(): String? {
    val activity = MvPermissions.activity ?: return null
    val request = PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
    val chosen = mvResult(ActivityResultContracts.PickVisualMedia(), request) ?: return null
    return withContext(Dispatchers.IO) {
        val type = activity.contentResolver.getType(chosen)
        val extension = MimeTypeMap.getSingleton().getExtensionFromMimeType(type) ?: "jpg"
        val file = mvPhotoFile(extension) ?: return@withContext null
        val copied = activity.contentResolver.openInputStream(chosen)?.use { input ->
            file.outputStream().use { input.copyTo(it) }
        }
        if (copied == null) null else Uri.fromFile(file).toString()
    }
}

/** Lets the person take a photo with the camera, and gives the file URL of it. */
@Suppress("UNUSED_PARAMETER")
suspend fun takePhoto(reason: String): String? {
    val activity = MvPermissions.activity ?: return null
    if (!activity.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) return null
    val declared = activity.packageManager
        .getPackageInfo(activity.packageName, PackageManager.GET_PERMISSIONS)
        .requestedPermissions?.contains(Manifest.permission.CAMERA) == true
    if (declared && !mvAsk(arrayOf(Manifest.permission.CAMERA)) { given -> given.all { it } }) return null
    val file = mvPhotoFile("jpg") ?: return null
    val target = FileProvider.getUriForFile(activity, "${activity.packageName}.mavis.photos", file)
    val taken = mvResult(ActivityResultContracts.TakePicture(), target) == true
    if (taken && file.length() > 0) return Uri.fromFile(file).toString()
    file.delete()
    return null
}
