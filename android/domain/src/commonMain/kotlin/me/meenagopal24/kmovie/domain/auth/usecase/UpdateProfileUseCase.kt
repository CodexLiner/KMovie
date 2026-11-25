package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.ProfileData
import me.meenagopal24.kmovie.domain.auth.models.UpdateProfileRequest
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class UpdateProfileUseCase(
    private val repository: AuthRepository
) {
    operator fun invoke(request: UpdateProfileRequest): Flow<ResponseResult<ProfileData>> {
        return repository.updateProfile(request)
    }
}

