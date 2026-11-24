package me.meenagopal24.kmovie.network

import me.meenagopal24.kmovie.core.network.TokenRefreshHandler
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository
import me.meenagopal24.kmovie.domain.store.SessionManager

class TokenRefreshHandlerImpl(
    private val sessionManager: SessionManager,
    private val authRepository: AuthRepository
) : TokenRefreshHandler {

    override suspend fun refreshToken(failedToken: String?): Boolean {
        return authRepository.performTokenRefresh(failedToken)
    }

    override suspend fun getCurrentToken(): String? {
        return sessionManager.getUser()?.accessToken
    }

    override suspend fun logout() {
        sessionManager.logout()
    }
}
