package me.meenagopal24.kmovie.data.auth

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.onEach
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository
import me.meenagopal24.kmovie.domain.store.SessionManager
import me.meenagopal24.kmovie.domain.store.models.UserSession

class AuthRepositoryImpl(
    private val remoteDataSource: AuthRemoteDataSource,
    private val sessionManager: SessionManager
) : AuthRepository {

    override fun login(request: LoginRequest): Flow<ResponseResult<LoginData>> {
        return remoteDataSource.login(request).onEach { result ->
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

    override fun getUserProfile(): Flow<ResponseResult<ProfileData>> {
        return remoteDataSource.getUserProfile()
    }
}
