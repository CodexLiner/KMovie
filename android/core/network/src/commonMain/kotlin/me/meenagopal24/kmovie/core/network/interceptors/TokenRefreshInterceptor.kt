package me.meenagopal24.kmovie.core.network.interceptors

import io.ktor.client.statement.HttpResponse
import io.ktor.http.HttpStatusCode
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import me.meenagopal24.kmovie.core.network.TokenRefreshHandler

class TokenRefreshInterceptor(
    private val handler: TokenRefreshHandler
) {
    private val mutex = Mutex()

    suspend fun handleResponse(response: HttpResponse): Boolean = mutex.withLock {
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
