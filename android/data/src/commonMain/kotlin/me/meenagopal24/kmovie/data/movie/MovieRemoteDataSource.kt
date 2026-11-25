package me.meenagopal24.kmovie.data.movie

import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.common.utils.device.DeviceManager
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.movie.models.CreatePlaybackSessionRequest
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData

interface MovieRemoteDataSource {
    fun fetchHomeData(): Flow<ResponseResult<HomeData>>
    fun fetchMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>>
    fun createPlaybackSession(movieId: String): Flow<ResponseResult<PlaybackSessionData>>
    fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>>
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

    override fun createPlaybackSession(movieId: String): Flow<ResponseResult<PlaybackSessionData>> = executeNetworkCall {
        httpClient.post("playback/session") {
            setBody(CreatePlaybackSessionRequest(movieId = movieId, deviceId = DeviceManager.getDeviceId()))
        }
    }

    override fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.post("playback/heartbeat") {
            setBody(request)
        }
    }
}
