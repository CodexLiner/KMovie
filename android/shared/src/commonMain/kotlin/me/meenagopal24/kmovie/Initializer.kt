package me.meenagopal24.kmovie

import io.ktor.http.HttpHeaders
import kotlinx.coroutines.runBlocking
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.mapHttpError
import me.meenagopal24.kmovie.domain.store.SessionManager

object Initializer {
    private const val BASE_URL = "https://c003-2409-40c4-48-260f-7100-f80c-d3a1-d702.ngrok-free.app/api/v1"

    fun initNetwork(sessionManager: SessionManager) {
        NetworkClientConfig.baseUrl = BASE_URL
        NetworkClientConfig.addHeaders {
            val user = runBlocking { sessionManager.getUser() }
            val token = user?.accessToken?.ifEmpty { null }.orEmpty()
            val language = runBlocking { sessionManager.getLanguage() }

            if (token.isNotEmpty()) {
                append(HttpHeaders.Authorization, "Bearer $token")
            }
            append("Accept-Language", language)
        }

        KMovieNetwork.httpCodeMapper { code ->
            code.mapHttpError()
        }
    }
}
