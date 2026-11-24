package me.meenagopal24.kmovie.core.network.utils

import io.ktor.client.call.body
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
import me.meenagopal24.kmovie.core.network.models.BaseResponse

fun <T> executeNetworkCall(call: suspend () -> HttpResponse): Flow<ResponseResult<T>> = flow {
    val response = call()
    if (response.status.isSuccess()) {
        val baseResponse = response.body<BaseResponse<T>>()
        if (baseResponse.data != null) {
            emit(ResponseResult.Success(baseResponse.data))
        } else if (baseResponse.isSuccessful) {
            @Suppress("UNCHECKED_CAST")
            emit(ResponseResult.Success(Unit as T))
        } else {
            emit(ResponseResult.Error(message = baseResponse.message, code = response.status.value))
        }
    } else {
        emit(
            ResponseResult.Error(
                message = response.status.value.mapHttpError(),
                code = response.status.value
            )
        )
    }
}.catch { e ->
    emit(ResponseResult.Error(message = e.message ?: "Network call failed", exception = e.toString()))
}.flowOn(Dispatchers.IO).onStart { emit(ResponseResult.Loading) }
