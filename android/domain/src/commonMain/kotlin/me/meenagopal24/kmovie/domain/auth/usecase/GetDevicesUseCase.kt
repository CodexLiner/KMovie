package me.meenagopal24.kmovie.domain.auth.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.auth.models.DeviceInfo
import me.meenagopal24.kmovie.domain.auth.repository.AuthRepository

class GetDevicesUseCase(
    private val authRepository: AuthRepository
) {
    operator fun invoke(): Flow<ResponseResult<List<DeviceInfo>>> {
        return authRepository.getDevices()
    }
}
