package me.meenagopal24.kmovie.core.network.models

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

@Serializable
data class BaseResponse<T>(
    val success: Boolean = false,
    val status: Boolean = false,
    val message: String = "",
    val error: JsonElement? = null,
    val data: T? = null,
    val timestamp: String? = null
) {
    val isSuccessful: Boolean
        get() = success || status
}
