package me.meenagopal24.kmovie.core.network.utils

import io.ktor.client.call.body
import io.ktor.client.plugins.ClientRequestException
import io.ktor.client.plugins.RedirectResponseException
import io.ktor.client.plugins.ServerResponseException
import io.ktor.client.statement.HttpResponse
import io.ktor.http.isSuccess
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.IO
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.onStart
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.KMovieNetwork
import me.meenagopal24.kmovie.core.network.models.BaseResponse

suspend inline fun <reified T> HttpResponse.toResponseResult(): ResponseResult<T> {
    return try {
        if (status.isSuccess()) {
            val baseResponse = body<BaseResponse<T>>()
            if (baseResponse.data != null) {
                ResponseResult.Success(baseResponse.data)
            } else if (baseResponse.isSuccessful) {
                @Suppress("UNCHECKED_CAST")
                ResponseResult.Success(Unit as T)
            } else {
                ResponseResult.Error(
                    message = baseResponse.message.ifEmpty { "API returned error" },
                    code = status.value
                )
            }
        } else {
            val errorMsg = KMovieNetwork.httpCodeMapper(status.value) ?: status.value.mapHttpError()
            ResponseResult.Error(message = errorMsg, code = status.value)
        }
    } catch (e: RedirectResponseException) {
        ResponseResult.Error(
            message = e.response.status.value.mapHttpError(),
            code = e.response.status.value
        )
    } catch (e: ClientRequestException) {
        ResponseResult.Error(
            message = e.response.status.value.mapHttpError(),
            code = e.response.status.value
        )
    } catch (e: ServerResponseException) {
        ResponseResult.Error(
            message = e.response.status.value.mapHttpError(),
            code = e.response.status.value
        )
    } catch (e: Exception) {
        ResponseResult.Error(
            message = e.message ?: "Failed to parse response",
            exception = e.toString()
        )
    }
}

inline fun <reified T> executeNetworkCall(
    crossinline call: suspend () -> HttpResponse
): Flow<ResponseResult<T>> = flow {
    val response = call()
    emit(response.toResponseResult<T>())
}.catch { e ->
    emit(
        ResponseResult.Error(
            message = e.message ?: "Network call failed",
            exception = e.toString()
        )
    )
}.flowOn(Dispatchers.IO).onStart { emit(ResponseResult.Loading) }
