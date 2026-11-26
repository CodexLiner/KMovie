package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.GoogleSignInRequest
import me.meenagopal24.kmovie.domain.auth.models.LoginData
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class GoogleSignInUseCase(
    private val repository: AuthRepository
) {
    operator fun invoke(request: GoogleSignInRequest): Flow<ResponseResult<LoginData>> {
        return repository.googleSignIn(request)
    }
}
