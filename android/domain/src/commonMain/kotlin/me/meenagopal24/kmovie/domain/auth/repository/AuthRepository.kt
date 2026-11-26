package me.meenagopal24.kmovie.domain.auth.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenRequest
import me.meenagopal24.kmovie.domain.auth.models.RegisterRequest
import me.meenagopal24.kmovie.domain.auth.models.UpdateProfileRequest

interface AuthRepository {
    fun login(request: LoginRequest): Flow<ResponseResult<LoginData>>
    fun googleSignIn(request: GoogleSignInRequest): Flow<ResponseResult<LoginData>>
    fun register(request: RegisterRequest): Flow<ResponseResult<LoginData>>
    fun logout(): Flow<ResponseResult<Unit>>
    fun getUserProfile(): Flow<ResponseResult<ProfileData>>
    fun updateProfile(request: UpdateProfileRequest): Flow<ResponseResult<ProfileData>>
    fun getDevices(): Flow<ResponseResult<List<DeviceInfo>>>
    fun removeDevice(deviceId: String): Flow<ResponseResult<Unit>>
    fun refreshToken(request: RefreshTokenRequest): Flow<ResponseResult<RefreshTokenData>>
    suspend fun performTokenRefresh(failedToken: String? = null): Boolean
}
