package me.meenagopal24.kmovie.feature.auth

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.RegisterRequest
import me.meenagopal24.kmovie.domain.auth.usecase.RegisterUseCase

@Immutable
data class RegisterUiState(
    val fullName: String = "",
    val email: String = "",
    val password: String = "",
    val isPasswordVisible: Boolean = false,
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

sealed interface RegisterUiEffect {
    data object NavigateToHome : RegisterUiEffect
}

class RegisterViewModel(
    private val registerUseCase: RegisterUseCase
) : ViewModel() {

    private val _uiState = MutableStateFlow(RegisterUiState())
    val uiState: StateFlow<RegisterUiState> = _uiState.asStateFlow()

    private val _uiEffect = Channel<RegisterUiEffect>(Channel.BUFFERED)
    val uiEffect = _uiEffect.receiveAsFlow()

    fun onFullNameChanged(value: String) {
        _uiState.update { it.copy(fullName = value, errorMessage = null) }
    }

    fun onEmailChanged(value: String) {
        _uiState.update { it.copy(email = value, errorMessage = null) }
    }

    fun onPasswordChanged(value: String) {
        _uiState.update { it.copy(password = value, errorMessage = null) }
    }

    fun togglePasswordVisibility() {
        _uiState.update { it.copy(isPasswordVisible = !it.isPasswordVisible) }
    }

    fun register(
        emptyNameError: String,
        emptyEmailError: String,
        shortPasswordError: String,
        fallbackError: String
    ) {
        val state = _uiState.value
        val name = state.fullName.trim()
        val email = state.email.trim()
        val password = state.password

        when {
            name.length < 2 -> {
                _uiState.update { it.copy(errorMessage = emptyNameError) }
                return
            }
            email.isEmpty() -> {
                _uiState.update { it.copy(errorMessage = emptyEmailError) }
                return
            }
            password.length < 8 -> {
                _uiState.update { it.copy(errorMessage = shortPasswordError) }
                return
            }
        }

        viewModelScope.launch {
            registerUseCase(
                RegisterRequest(
                    email = email,
                    password = password,
                    fullName = name
                )
            ).collect { result ->
                when (result) {
                    is ResponseResult.Loading -> {
                        _uiState.update { it.copy(isLoading = true, errorMessage = null) }
                    }

                    is ResponseResult.Success -> {
                        _uiState.update { it.copy(isLoading = false) }
                        _uiEffect.send(RegisterUiEffect.NavigateToHome)
                    }

                    is ResponseResult.Error -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = result.message.ifBlank { fallbackError }
                            )
                        }
                    }

                    is ResponseResult.NetworkError -> {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                errorMessage = fallbackError
                            )
                        }
                    }
                }
            }
        }
    }
}

