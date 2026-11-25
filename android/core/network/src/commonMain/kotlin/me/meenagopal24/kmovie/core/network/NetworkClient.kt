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
import io.ktor.client.request.header
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.serialization.kotlinx.json.json
import kotlinx.coroutines.runBlocking
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig

object KMovieNetwork {

    var httpCodeMapper: (Int) -> String? = { null }
    private var mKtorClient: HttpClient? = null
    var tokenRefreshHandler: TokenRefreshHandler? = null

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
                    val isAuthEndpoint = path.contains("auth/token/refresh") || path.contains("auth/user/login")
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
                    val isAuthEndpoint = path.contains("auth/token/refresh") || path.contains("auth/user/login")

                    if (isAuthEndpoint) {
                        return@intercept execute(request)
                    }

                    var response = execute(request)
                    if (response.response.status.value == 401) {
                        val handler = tokenRefreshHandler
                        if (handler != null) {
                            val failedToken = handler.getCurrentToken()
                            val refreshed = handler.refreshToken(failedToken)
                            if (refreshed) {
                                val newToken = handler.getCurrentToken()
                                if (!newToken.isNullOrBlank()) {
                                    request.headers.remove(HttpHeaders.Authorization)
                                    request.headers.append(HttpHeaders.Authorization, "Bearer $newToken")
                                }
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

    fun httpCodeMapper(block: (Int) -> String?) {
        httpCodeMapper = block
    }
}
