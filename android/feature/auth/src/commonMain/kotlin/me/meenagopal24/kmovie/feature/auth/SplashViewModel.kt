package me.meenagopal24.kmovie.feature.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.domain.store.SessionManager

sealed class SplashEffect {
    data object NavigateToHome : SplashEffect()
    data object NavigateToLogin : SplashEffect()
}

class SplashViewModel(
    private val sessionManager: SessionManager
) : ViewModel() {

    private val _event = MutableSharedFlow<SplashEffect>()
    val event = _event.asSharedFlow()

    fun checkNavigationTarget() {
        viewModelScope.launch {
            val user = sessionManager.getUser()
            val isSkipped = sessionManager.isLoginSkipped()

            if (user != null || isSkipped) {
                _event.emit(SplashEffect.NavigateToHome)
            } else {
                _event.emit(SplashEffect.NavigateToLogin)
            }
        }
    }
}
