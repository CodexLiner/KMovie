package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.models.RegisterRequest
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class RegisterUseCase(
    private val repository: AuthRepository
) {
    operator fun invoke(request: RegisterRequest): Flow<ResponseResult<LoginData>> {
        return repository.register(request)
    }
}

