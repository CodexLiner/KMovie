package me.meenagopal24.kmovie.domain.config.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.config.models.AppConfigData

interface ConfigRepository {
    fun getConfig(forceRefresh: Boolean = false): Flow<ResponseResult<AppConfigData>>
    fun getCachedConfig(): AppConfigData?
}
