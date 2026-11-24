package me.meenagopal24.kmovie.core.network

interface TokenRefreshHandler {
    /**
     * Refreshes the access token.
     * @param failedToken The token that failed and triggered the refresh.
     * @return true if refresh was successful or if token was refreshed by another call.
     */
    suspend fun refreshToken(failedToken: String? = null): Boolean
    suspend fun getCurrentToken(): String?
    suspend fun logout()
}
