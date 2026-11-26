package me.meenagopal24.kmovie.data.auth

import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenRequest
import me.meenagopal24.kmovie.domain.auth.models.RegisterRequest
import me.meenagopal24.kmovie.domain.auth.models.UpdateProfileRequest

interface AuthRemoteDataSource {
    fun login(request: LoginRequest): Flow<ResponseResult<LoginData>>
    fun googleSignIn(request: GoogleSignInRequest): Flow<ResponseResult<LoginData>>
    fun register(request: RegisterRequest): Flow<ResponseResult<LoginData>>
    fun logout(): Flow<ResponseResult<Unit>>
    fun getUserProfile(): Flow<ResponseResult<ProfileData>>
    fun updateProfile(request: UpdateProfileRequest): Flow<ResponseResult<ProfileData>>
    fun getDevices(): Flow<ResponseResult<List<DeviceInfo>>>
    fun removeDevice(deviceId: String): Flow<ResponseResult<Unit>>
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

    override fun googleSignIn(request: GoogleSignInRequest): Flow<ResponseResult<LoginData>> = executeNetworkCall {
        httpClient.post("auth/user/google") {
            setBody(request)
        }
    }

    override fun register(request: RegisterRequest): Flow<ResponseResult<LoginData>> = executeNetworkCall {
        httpClient.post("auth/user/register") {
            setBody(request)
        }
    }

    override fun logout(): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.post("auth/logout")
    }

    override fun getUserProfile(): Flow<ResponseResult<ProfileData>> = executeNetworkCall {
        httpClient.get("users/me/profile")
    }

    override fun updateProfile(request: UpdateProfileRequest): Flow<ResponseResult<ProfileData>> = executeNetworkCall {
        httpClient.patch("users/me/profile") {
            setBody(request)
        }
    }

    override fun getDevices(): Flow<ResponseResult<List<DeviceInfo>>> = executeNetworkCall {
        httpClient.get("users/me/devices")
    }

    override fun removeDevice(deviceId: String): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.delete("users/me/devices/$deviceId")
    }

    override fun refreshToken(request: RefreshTokenRequest): Flow<ResponseResult<RefreshTokenData>> = executeNetworkCall {
        httpClient.post("auth/token/refresh") {
            setBody(request)
        }
    }
}
