package me.meenagopal24.kmovie.feature.auth.presentation

data class LoginUiState(
    val email: String = "viewer@kmovie.com",
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

sealed class LoginAction {
    data class SetEmail(val email: String) : LoginAction()
    data class SetLoading(val isLoading: Boolean) : LoginAction()
    data class SetError(val message: String?) : LoginAction()
}

sealed class LoginEffect {
    data object LoginSuccess : LoginEffect()
}

class LoginReducer {
    fun reduce(state: LoginUiState, action: LoginAction): LoginUiState {
        return when (action) {
            is LoginAction.SetEmail -> state.copy(email = action.email)
            is LoginAction.SetLoading -> state.copy(isLoading = action.isLoading)
            is LoginAction.SetError -> state.copy(errorMessage = action.message)
        }
    }
}
