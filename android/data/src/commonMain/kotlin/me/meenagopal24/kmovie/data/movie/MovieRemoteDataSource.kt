package me.meenagopal24.kmovie.data.movie

import io.ktor.client.HttpClient
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.common.utils.device.DeviceManager
import me.meenagopal24.kmovie.core.network.utils.executeNetworkCall
import me.meenagopal24.kmovie.domain.movie.models.CreatePlaybackSessionRequest
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.HomeSection
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.MovieLikeStatusData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackStopRequest
import me.meenagopal24.kmovie.domain.movie.models.WatchlistStatusData

interface MovieRemoteDataSource {
    fun fetchHomeData(): Flow<ResponseResult<HomeData>>
    fun fetchSectionItems(sectionId: String, page: Int, limit: Int): Flow<ResponseResult<HomeSection>>
    fun fetchCollectionMovies(collectionId: String, page: Int, limit: Int): Flow<ResponseResult<List<Movie>>>
    fun fetchMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>>
    fun createPlaybackSession(movieId: String, episodeId: String? = null): Flow<ResponseResult<PlaybackSessionData>>
    fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>>
    fun stopPlayback(request: PlaybackStopRequest): Flow<ResponseResult<Unit>>
    fun checkWatchlistStatus(movieId: String): Flow<ResponseResult<WatchlistStatusData>>
    fun addToWatchlist(movieId: String): Flow<ResponseResult<Unit>>
    fun removeFromWatchlist(movieId: String): Flow<ResponseResult<Unit>>
    fun likeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>>
    fun unlikeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>>
}

class MovieRemoteDataSourceImpl(
    private val httpClient: HttpClient
) : MovieRemoteDataSource {

    override fun fetchHomeData(): Flow<ResponseResult<HomeData>> = executeNetworkCall {
        httpClient.get("home")
    }

    override fun fetchSectionItems(sectionId: String, page: Int, limit: Int): Flow<ResponseResult<HomeSection>> = executeNetworkCall {
        httpClient.get("home/sections/$sectionId/items") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun fetchMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>> = executeNetworkCall {
        httpClient.get("movies/$movieId")
    }

    override fun createPlaybackSession(movieId: String, episodeId: String?): Flow<ResponseResult<PlaybackSessionData>> = executeNetworkCall {
        httpClient.post("playback/session") {
            setBody(
                CreatePlaybackSessionRequest(
                    movieId = movieId,
                    episodeId = episodeId,
                    deviceId = DeviceManager.getDeviceId()
                )
            )
        }
    }

    override fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.post("playback/heartbeat") {
            setBody(request)
        }
    }

    override fun stopPlayback(request: PlaybackStopRequest): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.post("playback/stop") {
            setBody(request)
        }
    }

    override fun checkWatchlistStatus(movieId: String): Flow<ResponseResult<WatchlistStatusData>> = executeNetworkCall {
        httpClient.get("users/me/watchlist/$movieId")
    }

    override fun addToWatchlist(movieId: String): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.post("users/me/watchlist/$movieId")
    }

    override fun removeFromWatchlist(movieId: String): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.delete("users/me/watchlist/$movieId")
    }

    override fun likeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> = executeNetworkCall {
        httpClient.post("users/me/likes/$movieId")
    }

    override fun unlikeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> = executeNetworkCall {
        httpClient.delete("users/me/likes/$movieId")
    }

    override fun fetchCollectionMovies(collectionId: String, page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> = executeNetworkCall {
        httpClient.get("collections/$collectionId/movies") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }
}
