package me.meenagopal24.kmovie.feature.auth.presentation

data class LoginUiState(
    val email: String = "viewer@kmovie.com",
    val password: String = "ViewerSecret123!",
    val isPasswordVisible: Boolean = false,
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

sealed class LoginAction {
    data class SetEmail(val email: String) : LoginAction()
    data class SetPassword(val password: String) : LoginAction()
    data object TogglePasswordVisibility : LoginAction()
    data class SetLoading(val isLoading: Boolean) : LoginAction()
    data class SetError(val message: String?) : LoginAction()
}

sealed class LoginEffect {
    data object LoginSuccess : LoginEffect()
    data object SkipLogin : LoginEffect()
}

class LoginReducer {
    fun reduce(state: LoginUiState, action: LoginAction): LoginUiState {
        return when (action) {
            is LoginAction.SetEmail -> state.copy(email = action.email)
            is LoginAction.SetPassword -> state.copy(password = action.password)
            is LoginAction.TogglePasswordVisibility -> state.copy(isPasswordVisible = !state.isPasswordVisible)
            is LoginAction.SetLoading -> state.copy(isLoading = action.isLoading)
            is LoginAction.SetError -> state.copy(errorMessage = action.message)
        }
    }
}
