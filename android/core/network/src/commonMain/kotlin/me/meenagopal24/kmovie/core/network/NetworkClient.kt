package me.meenagopal24.kmovie.core.network

import io.ktor.client.HttpClient
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.HttpTimeoutConfig
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.plugins.logging.LogLevel
import io.ktor.client.plugins.logging.Logger
import io.ktor.client.plugins.logging.Logging
import io.ktor.client.plugins.logging.SIMPLE
import io.ktor.client.request.header
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.serialization.kotlinx.json.json
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig

object KMovieNetwork {

    internal var httpCodeMapper: (Int) -> String? = { null }
    private var mKtorClient: HttpClient? = null
    var tokenRefreshHandler: TokenRefreshHandler? = null

    val ktorClient: HttpClient
        get() {
            return mKtorClient ?: HttpClient {
                defaultRequest {
                    url(NetworkClientConfig.baseUrl)
                    header(HttpHeaders.ContentType, ContentType.Application.Json)
                    header(HttpHeaders.Accept, ContentType.Application.Json)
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
                    level = LogLevel.BODY
                }
            }.also { mKtorClient = it }
        }

    fun httpCodeMapper(block: (Int) -> String?) {
        httpCodeMapper = block
    }
}
