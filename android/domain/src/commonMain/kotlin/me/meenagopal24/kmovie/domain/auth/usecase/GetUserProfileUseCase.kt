package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class GetUserProfileUseCase(
    private val authRepository: AuthRepository
) {
    operator fun invoke(): Flow<ResponseResult<ProfileData>> {
        return authRepository.getUserProfile()
    }
}
