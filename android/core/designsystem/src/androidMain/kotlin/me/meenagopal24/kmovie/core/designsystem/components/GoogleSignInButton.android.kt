package me.meenagopal24.kmovie.core.designsystem.components

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.util.Log
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.CancellationException

private const val TAG = "GoogleSignIn"

private tailrec fun Context.findActivity(): Activity? = when (this) {
    is Activity -> this
    is ContextWrapper -> baseContext.findActivity()
    else -> null
}

actual class GoogleSignInLauncher(
    private val context: Context
) {
    actual suspend fun launch(serverClientId: String): Result<String> {
        val activity = context.findActivity() ?: context
        val credentialManager = CredentialManager.create(activity)

        val googleIdRequest = GetCredentialRequest.Builder()
            .addCredentialOption(
                GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(false)
                    .setServerClientId(serverClientId)
                    .setAutoSelectEnabled(false)
                    .build()
            )
            .build()

        return try {
            extractGoogleIdToken(credentialManager.getCredential(request = googleIdRequest, context = activity).credential)
        } catch (e: GetCredentialCancellationException) {
            handleCancellation(e)
        } catch (e: NoCredentialException) {
            Log.w(TAG, "GetGoogleIdOption NoCredentialException, falling back to GetSignInWithGoogleOption", e)
            val signInRequest = GetCredentialRequest.Builder()
                .addCredentialOption(
                    GetSignInWithGoogleOption.Builder(serverClientId).build()
                )
                .build()
            try {
                extractGoogleIdToken(credentialManager.getCredential(request = signInRequest, context = activity).credential)
            } catch (fallbackError: GetCredentialCancellationException) {
                handleCancellation(fallbackError)
            } catch (fallbackError: Exception) {
                Log.e(TAG, "Google Sign-In fallback failed: ${fallbackError.message}", fallbackError)
                Result.failure(
                    IllegalStateException(
                        "No Google credential available (${fallbackError.message ?: "check Google account & OAuth SHA-1"})"
                    )
                )
            }
        } catch (e: Exception) {
            Log.e(TAG, "Google Sign-In failed: ${e::class.simpleName}: ${e.message}", e)
            Result.failure(IllegalStateException("${e::class.simpleName}: ${e.message ?: "Google Sign-In failed"}"))
        }
    }

    private fun handleCancellation(e: GetCredentialCancellationException): Result<String> {
        Log.w(TAG, "Google Sign-In cancelled: ${e.message}", e)
        val msg = e.message.orEmpty()
        return if (msg.contains("reauth failed", ignoreCase = true) || msg.contains("[16]")) {
            Result.failure(
                IllegalStateException(
                    "Google OAuth Android client (package + SHA-1) is not configured in Google Cloud Console."
                )
            )
        } else {
            Result.failure(CancellationException(msg))
        }
    }

    private fun extractGoogleIdToken(credential: androidx.credentials.Credential): Result<String> {
        return if (credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        ) {
            val googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.data)
            Result.success(googleIdTokenCredential.idToken)
        } else {
            Result.failure(IllegalStateException("Unexpected credential type: ${credential.type}"))
        }
    }
}

@Composable
actual fun rememberGoogleSignInLauncher(): GoogleSignInLauncher {
    val context = LocalContext.current
    return remember(context) { GoogleSignInLauncher(context) }
}
