package me.meenagopal24.kmovie.data.movie

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData

interface MovieRemoteDataSource {
    fun fetchHomeData(): Flow<ResponseResult<HomeData>>
    fun fetchMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>>
}

class MovieRemoteDataSourceImpl(
    private val httpClient: HttpClient
) : MovieRemoteDataSource {

    override fun fetchHomeData(): Flow<ResponseResult<HomeData>> = executeNetworkCall {
        httpClient.get("home")
    }

    override fun fetchMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>> = executeNetworkCall {
        httpClient.get("movies/$movieId")
    }
}
