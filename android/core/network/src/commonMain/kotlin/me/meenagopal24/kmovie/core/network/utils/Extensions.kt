package me.meenagopal24.kmovie.core.network.utils

import io.ktor.client.call.body
import io.ktor.client.plugins.ClientRequestException
import io.ktor.client.plugins.RedirectResponseException
import io.ktor.client.plugins.ResponseException
import io.ktor.client.plugins.ServerResponseException
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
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
    var parseError: Throwable? = null
    val parsedResponse = try {
        body<BaseResponse<T>>()
    } catch (e: Throwable) {
        parseError = e
        null
    }

    val apiErrorMessage = parsedResponse?.errorMessage

    if (parseError != null) {
        val rawBody = runCatching { bodyAsText() }.getOrDefault("<unable to read response body>")
        println("--------------------------------------------------")
        println("❌ [KMovieNetwork] JSON Parsing Error on URL: ${call.request.url}")
        println("❌ [KMovieNetwork] Exception: ${parseError.message}")
        parseError.printStackTrace()
        println("❌ [KMovieNetwork] Raw Response Body:")
        println(rawBody)
        println("--------------------------------------------------")
    }

    return try {
        if (status.isSuccess()) {
            if (parsedResponse != null) {
                if (parsedResponse.data != null) {
                    ResponseResult.Success(parsedResponse.data)
                } else if (parsedResponse.isSuccessful) {
                    @Suppress("UNCHECKED_CAST")
                    ResponseResult.Success(Unit as T)
                } else {
                    ResponseResult.Error(
                        message = apiErrorMessage ?: "API returned error",
                        code = status.value
                    )
                }
            } else {
                ResponseResult.Error(
                    message = "Failed to parse API response",
                    code = status.value
                )
            }
        } else {
            val fallbackMsg = KMovieNetwork.httpCodeMapper(status.value) ?: status.value.mapHttpError()
            ResponseResult.Error(
                message = apiErrorMessage ?: fallbackMsg,
                code = status.value
            )
        }
    } catch (e: RedirectResponseException) {
        val errorMsg = runCatching { e.response.body<BaseResponse<Unit>>().errorMessage }.getOrNull()
            ?: e.response.status.value.mapHttpError()
        ResponseResult.Error(message = errorMsg, code = e.response.status.value)
    } catch (e: ClientRequestException) {
        val errorMsg = runCatching { e.response.body<BaseResponse<Unit>>().errorMessage }.getOrNull()
            ?: e.response.status.value.mapHttpError()
        ResponseResult.Error(message = errorMsg, code = e.response.status.value)
    } catch (e: ServerResponseException) {
        val errorMsg = runCatching { e.response.body<BaseResponse<Unit>>().errorMessage }.getOrNull()
            ?: e.response.status.value.mapHttpError()
        ResponseResult.Error(message = errorMsg, code = e.response.status.value)
    } catch (e: ResponseException) {
        val errorMsg = runCatching { e.response.body<BaseResponse<Unit>>().errorMessage }.getOrNull()
            ?: e.response.status.value.mapHttpError()
        ResponseResult.Error(message = errorMsg, code = e.response.status.value)
    } catch (e: Exception) {
        ResponseResult.Error(
            message = apiErrorMessage ?: e.message ?: "Failed to parse response",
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
    println("❌ [KMovieNetwork] Network Call Failed: ${e.message}")
    e.printStackTrace()
    val errorMsg = if (e is ResponseException) {
        runCatching { e.response.body<BaseResponse<Unit>>().errorMessage }.getOrNull()
    } else null

    emit(
        ResponseResult.Error(
            message = errorMsg ?: e.message ?: "Network call failed",
            exception = e.toString()
        )
    )
}.flowOn(Dispatchers.IO).onStart { emit(ResponseResult.Loading) }
