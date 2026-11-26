package me.meenagopal24.kmovie.ui

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.usecase.GoogleSignInUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LoginUseCase

@Immutable
data class GlobalAuthState(
    val isVisible: Boolean = false,
    val email: String = "viewer@kmovie.com",
    val password: String = "ViewerSecret123!",
    val isSigningIn: Boolean = false,
    val errorMessage: String? = null
)

class GlobalAuthViewModel(
    private val globalUiManager: GlobalUiManager,
    private val loginUseCase: LoginUseCase,
    private val googleSignInUseCase: GoogleSignInUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(GlobalAuthState())
    val uiState: StateFlow<GlobalAuthState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            globalUiManager.signInDialogState.collect { isVisible ->
                _uiState.update {
                    if (isVisible) {
                        it.copy(
                            isVisible = true,
                            email = "",
                            password = "",
                            isSigningIn = false,
                            errorMessage = null
                        )
                    } else {
                        it.copy(isVisible = false, errorMessage = null)
                    }
                }
            }
        }
    }

    fun onEmailChanged(email: String) {
        _uiState.update { it.copy(email = email, errorMessage = null) }
    }

    fun onPasswordChanged(password: String) {
        _uiState.update { it.copy(password = password, errorMessage = null) }
    }

    fun dismissDialog() {
        globalUiManager.hideSignInDialog()
    }

    fun submitSignIn(
        emptyCredentialsMsg: String = "Email and password cannot be empty",
        successMsg: String = "Signed in successfully!",
        failedMsg: String = "Sign in failed. Check credentials.",
        networkErrorMsg: String = "Network connection failed. Try again."
    ) {
        val email = _uiState.value.email.trim()
        val password = _uiState.value.password

        if (email.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(errorMessage = emptyCredentialsMsg) }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isSigningIn = true, errorMessage = null) }
            handleAuthFlow(
                flow = loginUseCase(LoginRequest(email = email, password = password)),
                successMsg = successMsg,
                failedMsg = failedMsg,
                networkErrorMsg = networkErrorMsg
            )
        }
    }

    fun signInWithGoogle(
        idToken: String,
        successMsg: String = "Signed in successfully!",
        failedMsg: String = "Google Sign-In failed.",
        networkErrorMsg: String = "Network connection failed. Try again."
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isSigningIn = true, errorMessage = null) }
            handleAuthFlow(
                flow = googleSignInUseCase(GoogleSignInRequest(idToken = idToken)),
                successMsg = successMsg,
                failedMsg = failedMsg,
                networkErrorMsg = networkErrorMsg
            )
        }
    }

    fun showError(message: String) {
        _uiState.update { it.copy(errorMessage = message) }
    }

    private suspend fun handleAuthFlow(
        flow: kotlinx.coroutines.flow.Flow<ResponseResult<me.meenagopal24.kmovie.domain.auth.models.LoginData>>,
        successMsg: String,
        failedMsg: String,
        networkErrorMsg: String
    ) {
        flow.collect { result ->
            when (result) {
                is ResponseResult.Loading -> {
                    _uiState.update { it.copy(isSigningIn = true) }
                }
                is ResponseResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isSigningIn = false,
                            isVisible = false,
                            email = "",
                            password = "",
                            errorMessage = null
                        )
                    }
                    globalUiManager.showToast(successMsg)
                    globalUiManager.notifyAuthSuccess()
                }
                is ResponseResult.Error -> {
                    _uiState.update {
                        it.copy(
                            isSigningIn = false,
                            errorMessage = result.message.ifEmpty { failedMsg }
                        )
                    }
                }
                ResponseResult.NetworkError -> {
                    _uiState.update {
                        it.copy(
                            isSigningIn = false,
                            errorMessage = networkErrorMsg
                        )
                    }
                }
            }
        }
    }
}
