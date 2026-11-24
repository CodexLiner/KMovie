package me.meenagopal24.kmovie.data.movie

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class MovieRepositoryImpl(
    private val remoteDataSource: MovieRemoteDataSource
) : MovieRepository {

    override fun getHomeFeed(): Flow<ResponseResult<HomeData>> {
        return remoteDataSource.fetchHomeData()
    }

    override fun getMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>> {
        return remoteDataSource.fetchMovieDetails(movieId)
    }

    override fun createPlaybackSession(movieId: String): Flow<ResponseResult<PlaybackSessionData>> {
        return remoteDataSource.createPlaybackSession(movieId)
    }

    override fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>> {
        return remoteDataSource.sendPlaybackHeartbeat(request)
    }
}
