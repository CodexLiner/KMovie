package me.meenagopal24.kmovie.feature.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.withError
import me.meenagopal24.kmovie.common.utils.withSuccess
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.usecase.GoogleSignInUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LoginUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.feature.auth.presentation.LoginAction
import me.meenagopal24.kmovie.feature.auth.presentation.LoginEffect
import me.meenagopal24.kmovie.feature.auth.presentation.LoginReducer
import me.meenagopal24.kmovie.feature.auth.presentation.LoginUiState

class LoginViewModel(
    private val loginUseCase: LoginUseCase,
    private val googleSignInUseCase: GoogleSignInUseCase,
    private val sessionManager: SessionManager,
    private val globalUiManager: GlobalUiManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(LoginUiState())
    val uiState = _uiState.asStateFlow()

    private val reducer = LoginReducer()

    private val _event = MutableSharedFlow<LoginEffect>()
    val event = _event.asSharedFlow()

    private fun dispatch(action: LoginAction) {
        _uiState.value = reducer.reduce(_uiState.value, action)
    }

    fun onEmailChanged(email: String) {
        dispatch(LoginAction.SetEmail(email))
    }

    fun onPasswordChanged(password: String) {
        dispatch(LoginAction.SetPassword(password))
    }

    fun togglePasswordVisibility() {
        dispatch(LoginAction.TogglePasswordVisibility)
    }

    fun skipLogin() {
        viewModelScope.launch {
            sessionManager.setLoginSkipped(true)
            _event.emit(LoginEffect.SkipLogin)
        }
    }

    fun login() {
        val email = _uiState.value.email.trim()
        val password = _uiState.value.password.trim()

        if (email.isEmpty()) {
            viewModelScope.launch {
                globalUiManager.showToast("Please enter an email address")
            }
            return
        }

        if (password.isEmpty()) {
            viewModelScope.launch {
                globalUiManager.showToast("Please enter your password")
            }
            return
        }

        viewModelScope.launch {
            dispatch(LoginAction.SetLoading(true))
            dispatch(LoginAction.SetError(null))
            try {
                loginUseCase(LoginRequest(email = email, password = password)).collect { result ->
                    result.withSuccess {
                        _event.emit(LoginEffect.LoginSuccess)
                        globalUiManager.showToast("Login successful!")
                    }
                    result.withError { error ->
                        dispatch(LoginAction.SetError(error.message))
                        globalUiManager.showToast(error.message)
                    }
                }
            } catch (e: Exception) {
                dispatch(LoginAction.SetError(e.message ?: "Login failed"))
                globalUiManager.showToast(e.message ?: "Login failed")
            } finally {
                dispatch(LoginAction.SetLoading(false))
            }
        }
    }

    fun loginWithGoogle(idToken: String) {
        viewModelScope.launch {
            dispatch(LoginAction.SetLoading(true))
            dispatch(LoginAction.SetError(null))
            try {
                googleSignInUseCase(GoogleSignInRequest(idToken = idToken)).collect { result ->
                    result.withSuccess {
                        _event.emit(LoginEffect.LoginSuccess)
                        globalUiManager.showToast("Login successful!")
                    }
                    result.withError { error ->
                        dispatch(LoginAction.SetError(error.message))
                        globalUiManager.showToast(error.message)
                    }
                }
            } catch (e: Exception) {
                dispatch(LoginAction.SetError(e.message ?: "Google Sign-In failed"))
                globalUiManager.showToast(e.message ?: "Google Sign-In failed")
            } finally {
                dispatch(LoginAction.SetLoading(false))
            }
        }
    }

    fun showError(message: String) {
        dispatch(LoginAction.SetError(message))
        globalUiManager.showToast(message)
    }
}
