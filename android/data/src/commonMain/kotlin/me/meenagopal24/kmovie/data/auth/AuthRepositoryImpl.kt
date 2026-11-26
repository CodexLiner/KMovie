package me.meenagopal24.kmovie.data.auth

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.onEach
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.common.utils.device.DeviceManager
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenData
import me.meenagopal24.kmovie.domain.auth.models.RefreshTokenRequest
import me.meenagopal24.kmovie.domain.auth.models.RegisterRequest
import me.meenagopal24.kmovie.domain.auth.models.UpdateProfileRequest
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.domain.store.models.UserSession

class AuthRepositoryImpl(
    private val remoteDataSource: AuthRemoteDataSource,
    private val sessionManager: SessionManager
) : AuthRepository {

    override fun login(request: LoginRequest): Flow<ResponseResult<LoginData>> {
        return remoteDataSource.login(request).onEach(::saveAuthResult)
    }

    override fun googleSignIn(request: GoogleSignInRequest): Flow<ResponseResult<LoginData>> {
        return remoteDataSource.googleSignIn(request).onEach(::saveAuthResult)
    }

    private suspend fun saveAuthResult(result: ResponseResult<LoginData>) {
        if (result is ResponseResult.Success) {
            val data = result.data
            sessionManager.saveUser(
                UserSession(
                    accessToken = data.accessToken,
                    refreshToken = data.refreshToken,
                    user = data.user
                )
            )
        }
    }

    override fun register(request: RegisterRequest): Flow<ResponseResult<LoginData>> {
        return remoteDataSource.register(request).onEach { result ->
            if (result is ResponseResult.Success) {
                val data = result.data
                val session = UserSession(
                    accessToken = data.accessToken,
                    refreshToken = data.refreshToken,
                    user = data.user
                )
                sessionManager.saveUser(session)
            }
        }
    }

    override fun logout(): Flow<ResponseResult<Unit>> {
        return remoteDataSource.logout()
    }

    override fun getUserProfile(): Flow<ResponseResult<ProfileData>> {
        return remoteDataSource.getUserProfile()
    }

    override fun updateProfile(request: UpdateProfileRequest): Flow<ResponseResult<ProfileData>> {
        return remoteDataSource.updateProfile(request)
    }

    override fun getDevices(): Flow<ResponseResult<List<DeviceInfo>>> {
        return remoteDataSource.getDevices()
    }

    override fun removeDevice(deviceId: String): Flow<ResponseResult<Unit>> {
        return remoteDataSource.removeDevice(deviceId)
    }

    override fun refreshToken(request: RefreshTokenRequest): Flow<ResponseResult<RefreshTokenData>> {
        return remoteDataSource.refreshToken(request)
    }

    override suspend fun performTokenRefresh(failedToken: String?): Boolean {
        val user = sessionManager.getUser() ?: return false
        if (user.refreshToken.isEmpty()) return false

        if (failedToken != null && user.accessToken.isNotEmpty() && user.accessToken != failedToken) {
            return true
        }

        var success = false
        val request = RefreshTokenRequest(
            refreshToken = user.refreshToken,
            deviceId = DeviceManager.getDeviceId()
        )

        remoteDataSource.refreshToken(request).collect { result ->
            if (result is ResponseResult.Success) {
                val updatedSession = user.copy(
                    accessToken = result.data.accessToken,
                    refreshToken = result.data.refreshToken
                )
                sessionManager.saveUser(updatedSession)
                success = true
            }
        }

        return success
    }
}
