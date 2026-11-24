package me.meenagopal24.kmovie.core.network.interceptors

import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.header

class CustomHeaderInterceptor(
    private val getHeaders: suspend () -> Map<String, String>
) {
    suspend fun applyHeaders(builder: HttpRequestBuilder) {
        val headers = getHeaders()
        headers.forEach { (key, value) ->
            builder.header(key, value)
        }
    }
}
