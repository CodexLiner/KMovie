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
import me.meenagopal24.kmovie.domain.auth.usecase.GetUserProfileUseCase
import me.meenagopal24.kmovie.domain.store.SessionManager

data class ProfileUiState(
    val isLoading: Boolean = false,
    val profile: ProfileData? = null,
    val errorMessage: String? = null
)

class ProfileViewModel(
    private val getUserProfileUseCase: GetUserProfileUseCase,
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
            _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
            getUserProfileUseCase().collect { result ->
                result.withSuccess { success ->
                    _uiState.value = _uiState.value.copy(
                        isLoading = false,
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

    fun logout(onLogoutComplete: () -> Unit) {
        viewModelScope.launch {
            sessionManager.logout()
            globalUiManager.showToast("Logged out")
            onLogoutComplete()
        }
    }
}
