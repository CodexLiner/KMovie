package me.meenagopal24.kmovie.core.network.models

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive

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

    val errorMessage: String?
        get() {
            if (message.isNotEmpty()) return message
            val err = error ?: return null
            if (err is JsonPrimitive && err.isString) {
                return err.content
            }
            if (err is JsonObject) {
                val msg = runCatching { err["message"]?.jsonPrimitive?.contentOrNull }.getOrNull()
                if (!msg.isNullOrEmpty()) return msg
                val code = runCatching { err["code"]?.jsonPrimitive?.contentOrNull }.getOrNull()
                if (!code.isNullOrEmpty()) return code
            }
            return null
        }
}
