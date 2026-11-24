package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.LoginRequest
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class LoginUseCase(
    private val authRepository: AuthRepository
) {
    operator fun invoke(request: LoginRequest): Flow<ResponseResult<LoginData>> {
        return authRepository.login(request)
    }
}
