package me.meenagopal24.kmovie.common.utils

import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow

data class ToastMessage(
    val message: String,
    val actionLabel: String? = null,
    val onAction: (() -> Unit)? = null
)

class GlobalUiManager {
    private val _loaderState = MutableStateFlow(false)
    val loaderState: StateFlow<Boolean> = _loaderState.asStateFlow()

    private val _toastEvents = MutableSharedFlow<ToastMessage?>(extraBufferCapacity = 8)
    val toastEvents: SharedFlow<ToastMessage?> = _toastEvents.asSharedFlow()

    private val _signInDialogState = MutableStateFlow(false)
    val signInDialogState: StateFlow<Boolean> = _signInDialogState.asStateFlow()

    private var onAuthSuccessAction: (() -> Unit)? = null

    fun showLoader() {
        _loaderState.value = true
    }

    fun hideLoader() {
        _loaderState.value = false
    }

    fun showToast(message: String) {
        _toastEvents.tryEmit(ToastMessage(message = message))
    }

    /**
     * Emits a global sign-in prompt toast whose action opens [GlobalSignInOverlay].
     */
    fun showSignInPrompt(
        message: String,
        actionLabel: String,
        onAuthSuccess: (() -> Unit)? = null
    ) {
        _toastEvents.tryEmit(
            ToastMessage(
                message = message,
                actionLabel = actionLabel,
                onAction = { showSignInDialog(onAuthSuccess) }
            )
        )
    }

    fun dismissToast() {
        _toastEvents.tryEmit(null)
    }

    fun showSignInDialog(onSuccess: (() -> Unit)? = null) {
        onAuthSuccessAction = onSuccess
        _signInDialogState.value = true
    }

    fun hideSignInDialog() {
        _signInDialogState.value = false
        onAuthSuccessAction = null
    }

    fun notifyAuthSuccess() {
        val action = onAuthSuccessAction
        _signInDialogState.value = false
        onAuthSuccessAction = null
        action?.invoke()
    }
}
