package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class RemoveDeviceUseCase(
    private val authRepository: AuthRepository
) {
    operator fun invoke(deviceId: String): Flow<ResponseResult<Unit>> {
        return authRepository.removeDevice(deviceId)
    }
}
