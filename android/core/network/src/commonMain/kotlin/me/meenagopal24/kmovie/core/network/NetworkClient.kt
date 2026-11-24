package me.meenagopal24.kmovie.core.network

import io.ktor.client.HttpClient
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.HttpTimeoutConfig
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.logging.LogLevel
import io.ktor.client.plugins.logging.Logger
import io.ktor.client.plugins.logging.Logging
import io.ktor.client.plugins.logging.SIMPLE
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

object KMovieNetwork {

    val jsonConfig = Json {
        ignoreUnknownKeys = true
        isLenient = true
        prettyPrint = true
        encodeDefaults = true
    }

    private var mKtorClient: HttpClient? = null

    val ktorClient: HttpClient
        get() {
            return mKtorClient ?: HttpClient {
                install(ContentNegotiation) {
                    json(jsonConfig)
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
}
