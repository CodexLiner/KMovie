package me.meenagopal24.kmovie.common.utils

sealed class ResponseResult<out T> {
    data class Success<T>(val data: T) : ResponseResult<T>()
    data class Error(
        val message: String = "Something went wrong",
        val code: Int = -1,
        val exception: String = ""
    ) : ResponseResult<Nothing>()

    data object Loading : ResponseResult<Nothing>()
    data object NetworkError : ResponseResult<Nothing>()
}

inline fun <T, R> ResponseResult<T>.mapSuccess(transform: (T) -> R): ResponseResult<R> {
    return when (this) {
        is ResponseResult.Success -> ResponseResult.Success(transform(data))
        is ResponseResult.Error -> this
        ResponseResult.Loading -> ResponseResult.Loading
        ResponseResult.NetworkError -> ResponseResult.NetworkError
    }
}

suspend fun <T> ResponseResult<T>.withSuccess(block: suspend (ResponseResult.Success<T>) -> Unit) {
    if (this is ResponseResult.Success) block(this)
}

suspend fun <T> ResponseResult<T>.withError(block: suspend (ResponseResult.Error) -> Unit) {
    if (this is ResponseResult.Error) block(this)
}

suspend fun <T> ResponseResult<T>.withLoading(block: suspend (ResponseResult.Loading) -> Unit) {
    if (this is ResponseResult.Loading) block(this)
}

suspend fun <T> ResponseResult<T>.doOnNetworkError(block: suspend (ResponseResult.NetworkError) -> Unit) {
    if (this is ResponseResult.NetworkError) block(this)
}
