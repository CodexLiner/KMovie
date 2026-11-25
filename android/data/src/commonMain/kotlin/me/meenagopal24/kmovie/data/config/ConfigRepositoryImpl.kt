package me.meenagopal24.kmovie.data.config

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.config.models.AppConfigData
import me.meenagopal24.kmovie.domain.config.repository.ConfigRepository

class ConfigRepositoryImpl(
    private val remoteDataSource: ConfigRemoteDataSource
) : ConfigRepository {

    private val cachedConfig = MutableStateFlow<AppConfigData?>(null)

    override fun getCachedConfig(): AppConfigData? = cachedConfig.value

    override fun getConfig(forceRefresh: Boolean): Flow<ResponseResult<AppConfigData>> = flow {
        val currentCache = cachedConfig.value
        if (currentCache != null) {
            emit(ResponseResult.Success(currentCache))
        }

        if (currentCache == null || forceRefresh) {
            remoteDataSource.fetchAppConfig().collect { result ->
                if (result is ResponseResult.Success) {
                    cachedConfig.value = result.data
                }
                emit(result)
            }
        }
    }
}
