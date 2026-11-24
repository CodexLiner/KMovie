package me.meenagopal24.kmovie

import io.ktor.http.HttpHeaders
import kotlinx.coroutines.runBlocking
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.mapHttpError
import me.meenagopal24.kmovie.domain.model.SessionManager

object Initializer {
    private const val BASE_URL = "https://api.themoviedb.org/3"
    var defaultAuthToken: String = "eyJhbGciOiJIUzI1NiJ9.demo_token"

    fun initNetwork(sessionManager: SessionManager? = null) {
        NetworkClientConfig.baseUrl = BASE_URL
        NetworkClientConfig.addHeaders {
            val user = runBlocking { sessionManager?.getUser() }
            val token = user?.accessToken?.ifEmpty { null } ?: defaultAuthToken
            val language = runBlocking { sessionManager?.getLanguage() } ?: "en"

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
