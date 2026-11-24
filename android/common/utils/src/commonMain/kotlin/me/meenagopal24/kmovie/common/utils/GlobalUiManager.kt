package me.meenagopal24.kmovie.common.utils

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class GlobalUiManager {
    private val _loaderState = MutableStateFlow(false)
    val loaderState: StateFlow<Boolean> = _loaderState.asStateFlow()

    private val _toastState = MutableStateFlow<String?>(null)
    val toastState: StateFlow<String?> = _toastState.asStateFlow()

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
        _toastState.value = message
    }

    fun hideToast() {
        _toastState.value = null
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
