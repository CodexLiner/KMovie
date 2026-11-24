package me.meenagopal24.kmovie.core.network.utils

fun Int.mapHttpError(): String {
    return when (this) {
        400 -> "Bad Request. Please check your inputs."
        401 -> "Unauthorized. Please log in again."
        403 -> "Forbidden. Access is denied."
        404 -> "Not Found. The requested resource does not exist."
        500 -> "Internal Server Error. Please try again later."
        502 -> "Bad Gateway. Server is unreachable."
        503 -> "Service Unavailable. Please try again shortly."
        else -> "An unexpected error occurred (Code $this)."
    }
}
