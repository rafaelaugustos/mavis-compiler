package mavis.generated

import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential

/** Signs in with Google through Credential Manager, and gives the ID token for the web client, or null. */
@Suppress("UNUSED_PARAMETER")
suspend fun signInWithGoogle(iosClientId: String, webClientId: String): String? {
    val activity = MvPermissions.activity ?: return null
    val option = GetGoogleIdOption.Builder()
        .setServerClientId(webClientId)
        .setFilterByAuthorizedAccounts(false)
        .build()
    val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
    return try {
        val credential = CredentialManager.create(activity).getCredential(activity, request).credential
        if (credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)
            GoogleIdTokenCredential.createFrom(credential.data).idToken
        else null
    } catch (_: Exception) {
        null
    }
}
