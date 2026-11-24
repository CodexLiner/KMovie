package me.meenagopal24.kmovie.common.utils

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class GlobalUiManager {
    private val _loaderState = MutableStateFlow(false)
    val loaderState: StateFlow<Boolean> = _loaderState.asStateFlow()

    private val _toastState = MutableStateFlow<String?>(null)
    val toastState: StateFlow<String?> = _toastState.asStateFlow()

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
}
