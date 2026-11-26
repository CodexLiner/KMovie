package me.meenagopal24.kmovie.core.network

import io.ktor.client.HttpClient
import io.ktor.client.plugins.HttpSend
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.HttpTimeoutConfig
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.plugins.logging.LogLevel
import io.ktor.client.plugins.logging.Logger
import io.ktor.client.plugins.logging.Logging
import io.ktor.client.plugins.logging.SIMPLE
import io.ktor.client.plugins.plugin
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.header
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import kotlin.io.encoding.Base64
import kotlin.time.Clock

object KMovieNetwork {

    var httpCodeMapper: (Int) -> String? = { null }
    private var mKtorClient: HttpClient? = null
    var tokenRefreshHandler: TokenRefreshHandler? = null
    private val refreshMutex = Mutex()
    private var skipProactiveForToken: String? = null

    val ktorClient: HttpClient
        get() {
            return mKtorClient ?: HttpClient {
                defaultRequest {
                    val base = NetworkClientConfig.baseUrl
                    val formattedBaseUrl = if (base.isNotEmpty() && !base.endsWith("/")) "$base/" else base
                    if (formattedBaseUrl.isNotEmpty()) {
                        url(formattedBaseUrl)
                    }
                    header(HttpHeaders.ContentType, ContentType.Application.Json)
                    header(HttpHeaders.Accept, ContentType.Application.Json)

                    val path = url.build().encodedPath
                    val isAuthEndpoint = path.contains("auth/token/refresh") ||
                        path.contains("auth/user/login") ||
                        path.contains("auth/user/google")
                    if (!isAuthEndpoint) {
                        headers.remove(HttpHeaders.Authorization)
                        val token = runCatching { runBlocking { tokenRefreshHandler?.getCurrentToken() } }.getOrNull()
                        if (!token.isNullOrBlank()) {
                            header(HttpHeaders.Authorization, "Bearer $token")
                        }
                    }
                    NetworkClientConfig.addHeaders?.invoke(headers)
                }

                install(ContentNegotiation) {
                    json(NetworkClientConfig.jsonConfig)
                }

                install(HttpTimeout) {
                    requestTimeoutMillis = HttpTimeoutConfig.INFINITE_TIMEOUT_MS
                    socketTimeoutMillis = HttpTimeoutConfig.INFINITE_TIMEOUT_MS
                    connectTimeoutMillis = 15_000L
                }

                install(Logging) {
                    logger = Logger.SIMPLE
                    level = LogLevel.ALL
                }
            }.also { client ->
                client.plugin(HttpSend).intercept { request ->
                    val path = request.url.build().encodedPath
                    val isAuthEndpoint = path.contains("auth/token/refresh") ||
                        path.contains("auth/user/login") ||
                        path.contains("auth/user/google")

                    if (isAuthEndpoint) {
                        return@intercept execute(request)
                    }

                    val handler = tokenRefreshHandler
                    val didProactiveRefresh = if (handler != null) {
                        ensureFreshTokenIfNeeded(request, handler)
                    } else {
                        false
                    }

                    var response = execute(request)
                    if (response.response.status.value == 401 && handler != null) {
                        if (didProactiveRefresh) {
                            handler.logout()
                        } else {
                            val failedToken = handler.getCurrentToken()
                            val refreshed = refreshAndUpdateAuthHeader(request, handler, failedToken)
                            if (refreshed) {
                                response = execute(request)
                            } else {
                                handler.logout()
                            }
                        }
                    }
                    response
                }
                mKtorClient = client
            }
        }

    /**
     * Proactively refreshes an expired or soon-to-expire JWT before executing the request so
     * optional-auth endpoints (such as Home) still receive personalized data instead of silently
     * falling back to an anonymous 200 response.
     *
     * @return true if a token refresh was actually performed for this request.
     */
    private suspend fun ensureFreshTokenIfNeeded(
        request: HttpRequestBuilder,
        handler: TokenRefreshHandler
    ): Boolean {
        val currentToken = handler.getCurrentToken()
        if (
            currentToken.isNullOrBlank() ||
            currentToken == skipProactiveForToken ||
            !isJwtExpiredOrExpiringSoon(currentToken)
        ) {
            return false
        }

        return refreshMutex.withLock {
            val latestToken = handler.getCurrentToken()
            if (latestToken.isNullOrBlank() || latestToken == skipProactiveForToken) {
                return@withLock false
            }

            if (!isJwtExpiredOrExpiringSoon(latestToken)) {
                applyBearerToken(request, latestToken)
                return@withLock false
            }

            if (handler.refreshToken(latestToken)) {
                val newToken = handler.getCurrentToken()
                if (!newToken.isNullOrBlank()) {
                    applyBearerToken(request, newToken)
                    // Guard against device clock skew where a freshly issued token still looks expired locally.
                    skipProactiveForToken = if (isJwtExpiredOrExpiringSoon(newToken)) newToken else null
                }
                true
            } else {
                skipProactiveForToken = latestToken
                false
            }
        }
    }

    private suspend fun refreshAndUpdateAuthHeader(
        request: HttpRequestBuilder,
        handler: TokenRefreshHandler,
        failedToken: String?
    ): Boolean = refreshMutex.withLock {
        val refreshed = handler.refreshToken(failedToken)
        if (refreshed) {
            handler.getCurrentToken()
                ?.takeIf { it.isNotBlank() }
                ?.let { applyBearerToken(request, it) }
        }
        refreshed
    }

    private fun applyBearerToken(request: HttpRequestBuilder, token: String) {
        request.headers.remove(HttpHeaders.Authorization)
        request.headers.append(HttpHeaders.Authorization, "Bearer $token")
    }

    private fun isJwtExpiredOrExpiringSoon(token: String, bufferSeconds: Long = 30L): Boolean {
        val parts = token.split('.')
        if (parts.size != 3) return false

        return runCatching {
            val payloadBytes = Base64.UrlSafe
                .withPadding(Base64.PaddingOption.ABSENT_OPTIONAL)
                .decode(parts[1])
            val payloadJson = payloadBytes.decodeToString()
            val expSeconds = NetworkClientConfig.jsonConfig
                .parseToJsonElement(payloadJson)
                .jsonObject["exp"]
                ?.jsonPrimitive
                ?.longOrNull ?: return false

            val nowSeconds = Clock.System.now().epochSeconds
            expSeconds <= nowSeconds + bufferSeconds
        }.getOrDefault(false)
    }

    fun httpCodeMapper(block: (Int) -> String?) {
        httpCodeMapper = block
    }
}
