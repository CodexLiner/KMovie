package me.meenagopal24.kmovie.feature.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.GlobalUiManager
import me.meenagopal24.kmovie.common.utils.withError
import me.meenagopal24.kmovie.common.utils.withSuccess
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.UpdateProfileRequest
import me.meenagopal24.kmovie.domain.auth.usecase.GetUserProfileUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.LogoutUseCase
import me.meenagopal24.kmovie.domain.auth.usecase.UpdateProfileUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager

data class ProfileUiState(
    val isLoading: Boolean = false,
    val isUpdating: Boolean = false,
    val requiresSignIn: Boolean = false,
    val profile: ProfileData? = null,
    val errorMessage: String? = null
)

class ProfileViewModel(
    private val getUserProfileUseCase: GetUserProfileUseCase,
    private val updateProfileUseCase: UpdateProfileUseCase,
    private val logoutUseCase: LogoutUseCase,
    private val sessionManager: SessionManager,
    private val globalUiManager: GlobalUiManager
) : ViewModel() {

    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState = _uiState.asStateFlow()

    init {
        loadProfile()
    }

    fun loadProfile() {
        viewModelScope.launch {
            if (sessionManager.getUser() == null) {
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    requiresSignIn = true,
                    profile = null,
                    errorMessage = null
                )
                return@launch
            }
            _uiState.value = _uiState.value.copy(isLoading = true, requiresSignIn = false, errorMessage = null)
            getUserProfileUseCase().collect { result ->
                result.withSuccess { success ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        requiresSignIn = false,
                        profile = success.data
                    )
                }
                result.withError { error ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
                        errorMessage = error.message
                    )
                }
            }
        }
    }

    fun requestSignIn() {
        globalUiManager.showSignInDialog { loadProfile() }
    }

    fun updateProfile(
        fullName: String,
        successMessage: String,
        errorMessage: String,
        onComplete: () -> Unit
    ) {
        val trimmed = fullName.trim()
        if (trimmed.length < 2) return
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isUpdating = true)
            updateProfileUseCase(UpdateProfileRequest(fullName = trimmed)).collect { result ->
                result.withSuccess { success ->
                    _uiState.value = _uiState.value.copy(
                        isUpdating = false,
                        profile = success.data
                    )
                    globalUiManager.showToast(successMessage)
                    onComplete()
                }
                result.withError {
                    _uiState.value = _uiState.value.copy(isUpdating = false)
                    globalUiManager.showToast(errorMessage)
                }
            }
        }
    }

    fun logout(loggedOutMessage: String, onLogoutComplete: () -> Unit) {
        viewModelScope.launch {
            logoutUseCase().collect { }
            sessionManager.logout()
            globalUiManager.showToast(loggedOutMessage)
            onLogoutComplete()
        }
    }
}
