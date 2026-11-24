package me.meenagopal24.kmovie.domain.auth.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.models.ProfileData

interface AuthRepository {
    fun login(request: LoginRequest): Flow<ResponseResult<LoginData>>
    fun getUserProfile(): Flow<ResponseResult<ProfileData>>
}
