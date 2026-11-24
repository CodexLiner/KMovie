package me.meenagopal24.kmovie.network

import me.meenagopal24.kmovie.core.network.TokenRefreshHandler

class TokenRefreshHandlerImpl : TokenRefreshHandler {
    private var token: String? = null

    override suspend fun refreshToken(failedToken: String?): Boolean {
        // Token refresh logic or API token renewal
        return true
    }

    override suspend fun getCurrentToken(): String? {
        return token
    }

    override suspend fun logout() {
        token = null
    }
}
