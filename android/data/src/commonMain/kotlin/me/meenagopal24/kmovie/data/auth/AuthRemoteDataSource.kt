package me.meenagopal24.kmovie.data.auth

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenRequest

interface AuthRemoteDataSource {
    fun login(request: LoginRequest): Flow<ResponseResult<LoginData>>
    fun getUserProfile(): Flow<ResponseResult<ProfileData>>
    fun refreshToken(request: RefreshTokenRequest): Flow<ResponseResult<RefreshTokenData>>
}

class AuthRemoteDataSourceImpl(
    private val httpClient: HttpClient
) : AuthRemoteDataSource {

    override fun login(request: LoginRequest): Flow<ResponseResult<LoginData>> = executeNetworkCall {
        httpClient.post("auth/user/login") {
            setBody(request)
        }
    }

    override fun getUserProfile(): Flow<ResponseResult<ProfileData>> = executeNetworkCall {
        httpClient.get("users/me/profile")
    }

    override fun refreshToken(request: RefreshTokenRequest): Flow<ResponseResult<RefreshTokenData>> = executeNetworkCall {
        httpClient.post("auth/token/refresh") {
            setBody(request)
        }
    }
}
