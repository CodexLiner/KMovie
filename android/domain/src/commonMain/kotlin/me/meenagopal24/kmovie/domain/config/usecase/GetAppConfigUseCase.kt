package me.meenagopal24.kmovie.domain.config.usecase

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.config.models.AppConfigData
import me.meenagopal24.kmovie.domain.config.repository.ConfigRepository

class GetAppConfigUseCase(
    private val configRepository: ConfigRepository
) {
    operator fun invoke(forceRefresh: Boolean = false): Flow<ResponseResult<AppConfigData>> {
        return configRepository.getConfig(forceRefresh)
    }

    fun getCached(): AppConfigData? {
        return configRepository.getCachedConfig()
    }
}
