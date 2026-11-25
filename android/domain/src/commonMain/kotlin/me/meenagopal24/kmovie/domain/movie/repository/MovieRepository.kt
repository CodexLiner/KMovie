package me.meenagopal24.kmovie.domain.movie.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.HomeSection
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.MovieLikeStatusData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackStopRequest
import me.meenagopal24.kmovie.domain.movie.models.WatchlistStatusData

interface MovieRepository {
    fun getHomeFeed(): Flow<ResponseResult<HomeData>>
    fun getSectionItems(sectionId: String, page: Int, limit: Int = 20): Flow<ResponseResult<HomeSection>>
    fun getCollectionMovies(collectionId: String, page: Int, limit: Int = 20): Flow<ResponseResult<List<Movie>>>
    fun getMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>>
    fun createPlaybackSession(movieId: String, episodeId: String? = null): Flow<ResponseResult<PlaybackSessionData>>
    fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>>
    fun stopPlayback(request: PlaybackStopRequest): Flow<ResponseResult<Unit>>
    fun checkWatchlistStatus(movieId: String): Flow<ResponseResult<WatchlistStatusData>>
    fun addToWatchlist(movieId: String): Flow<ResponseResult<Unit>>
    fun removeFromWatchlist(movieId: String): Flow<ResponseResult<Unit>>
    fun likeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>>
    fun unlikeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>>
}
