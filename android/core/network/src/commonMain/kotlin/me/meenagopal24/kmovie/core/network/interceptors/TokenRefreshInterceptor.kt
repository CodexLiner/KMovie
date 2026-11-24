package me.meenagopal24.kmovie.core.network.interceptors

import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpStatusCode
import me.meenagopal24.kmovie.core.network.TokenRefreshHandler

class TokenRefreshInterceptor(
    private val handler: TokenRefreshHandler
) {
    suspend fun handleResponse(response: HttpResponse): Boolean {
        if (response.status == HttpStatusCode.Unauthorized || response.status == HttpStatusCode.Forbidden) {
            val currentToken = handler.getCurrentToken()
            val success = handler.refreshToken(currentToken)
            if (!success) {
                handler.logout()
            }
            return success
        }
        return false
    }
}
