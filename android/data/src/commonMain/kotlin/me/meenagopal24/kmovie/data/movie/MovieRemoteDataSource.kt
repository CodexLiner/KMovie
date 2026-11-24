package me.meenagopal24.kmovie.data.movie

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.movie.models.HomeData

class MovieRemoteDataSource(
    private val httpClient: HttpClient
) {
    fun fetchHomeData(): Flow<ResponseResult<HomeData>> = executeNetworkCall {
        httpClient.get("/home")
    }
}
