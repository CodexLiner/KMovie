package me.meenagopal24.kmovie.data.config

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.config.models.AppConfigData

interface ConfigRemoteDataSource {
    fun fetchAppConfig(): Flow<ResponseResult<AppConfigData>>
}

class ConfigRemoteDataSourceImpl(
    private val httpClient: HttpClient
) : ConfigRemoteDataSource {

    override fun fetchAppConfig(): Flow<ResponseResult<AppConfigData>> = executeNetworkCall {
        httpClient.get("app/config")
    }
}
