package me.meenagopal24.kmovie

import io.ktor.http.HttpHeaders
import kotlinx.coroutines.runBlocking
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.mapHttpError
import me.meenagopal24.kmovie.domain.store.SessionManager

object Initializer {
    private const val BASE_URL = "https://c003-2409-40c4-48-260f-7100-f80c-d3a1-d702.ngrok-free.app/api/v1"
    var defaultAuthToken: String = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OTA5YmUwMi1kOTgwLTQ5N2UtODNkMS1mNTdlNWU2YzJlYWEiLCJlbWFpbCI6InZpZXdlckBrbW92aWUuY29tIiwidHlwZSI6IlVTRVIiLCJpc1ByZW1pdW0iOnRydWUsImRldmljZUlkIjoiYW5kcm9pZF90dl9saXZpbmdfcm9vbSIsImlhdCI6MTc5NTUyMjUxNSwiZXhwIjoxNzk1NTIzNDE1fQ.fw9pmHUvCFZBIyDvjU_l2PNiBlhTOg9mC9S4dI84S8U"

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
