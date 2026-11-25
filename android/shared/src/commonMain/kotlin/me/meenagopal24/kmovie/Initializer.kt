package me.meenagopal24.kmovie

import kotlinx.coroutines.runBlocking
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.NetworkClientConfig
import me.meenagopal24.kmovie.core.network.utils.mapHttpError
import me.meenagopal24.kmovie.domain.store.SessionManager

object Initializer {
    private const val BASE_URL = "https://dbd0-2409-40c4-48-260f-ac5d-302-11a3-6b9e.ngrok-free.app/api/v1"

    fun initNetwork(sessionManager: SessionManager) {
        NetworkClientConfig.baseUrl = BASE_URL
        NetworkClientConfig.addHeaders {
            val language = runBlocking { sessionManager.getLanguage() }
            append("Accept-Language", language)
        }

        KMovieNetwork.httpCodeMapper { code ->
            code.mapHttpError()
        }
    }
}
