package me.meenagopal24.kmovie.core.network.models

import io.ktor.http.ContentType
import io.ktor.http.HeadersBuilder
import io.ktor.http.HttpHeaders
import io.ktor.http.append
import kotlinx.serialization.json.Json

object NetworkClientConfig {
    var baseUrl: String = ""

    var jsonConfig: Json = Json {
        prettyPrint = false
        coerceInputValues = true
        isLenient = true
        encodeDefaults = true
        explicitNulls = false
        ignoreUnknownKeys = true
    }

    internal var addHeaders: (HeadersBuilder.() -> Unit)? = null

    fun getMainHeaders(): Map<String, String> {
        return HeadersBuilder().apply {
            append(HttpHeaders.ContentType, ContentType.Application.Json)
            append(HttpHeaders.Accept, ContentType.Application.Json)
            addHeaders?.invoke(this)
        }.build().entries().associate { (key, values) -> key to values.last() }
    }

    fun addHeaders(block: HeadersBuilder.() -> Unit) {
        addHeaders = block
    }
}
