package me.meenagopal24.kmovie.network

import me.meenagopal24.kmovie.core.network.TokenRefreshHandler
import me.meenagopal24.kmovie.domain.model.SessionManager

class TokenRefreshHandlerImpl(
    private val sessionManager: SessionManager
) : TokenRefreshHandler {

    override suspend fun refreshToken(failedToken: String?): Boolean {
        val user = sessionManager.getUser()
        if (failedToken != null && user?.accessToken != null && user.accessToken != failedToken) {
            return true
        }
        return true
    }

    override suspend fun getCurrentToken(): String? {
        return sessionManager.getUser()?.accessToken
    }

    override suspend fun logout() {
        sessionManager.logout()
    }
}
