package me.meenagopal24.kmovie.data.movie

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.GenreMoviesData
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.HomeSection
import me.meenagopal24.kmovie.domain.movie.models.Movie
import me.meenagopal24.kmovie.domain.movie.models.MovieDetailsData
import me.meenagopal24.kmovie.domain.movie.models.MovieLikeStatusData
import me.meenagopal24.kmovie.domain.movie.models.PersonDetailsData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackHeartbeatRequest
import me.meenagopal24.kmovie.domain.movie.models.PlaybackSessionData
import me.meenagopal24.kmovie.domain.movie.models.PlaybackStopRequest
import me.meenagopal24.kmovie.domain.movie.models.SearchFiltersData
import me.meenagopal24.kmovie.domain.movie.models.SearchResultData
import me.meenagopal24.kmovie.domain.movie.models.SearchSuggestionsData
import me.meenagopal24.kmovie.domain.movie.models.WatchlistStatusData
import me.meenagopal24.kmovie.domain.movie.repository.MovieRepository

class MovieRepositoryImpl(
    private val remoteDataSource: MovieRemoteDataSource
) : MovieRepository {

    override fun getHomeFeed(): Flow<ResponseResult<HomeData>> {
        return remoteDataSource.fetchHomeData()
    }

    override fun getSectionItems(sectionId: String, page: Int, limit: Int): Flow<ResponseResult<HomeSection>> {
        return remoteDataSource.fetchSectionItems(sectionId, page, limit)
    }

    override fun getCollectionMovies(collectionId: String, page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> {
        return remoteDataSource.fetchCollectionMovies(collectionId, page, limit)
    }

    override fun searchMovies(
        query: String?,
        genre: String?,
        isPremium: Boolean?,
        sortBy: String?,
        page: Int,
        limit: Int
    ): Flow<ResponseResult<SearchResultData>> {
        return remoteDataSource.searchMovies(query, genre, isPremium, sortBy, page, limit)
    }

    override fun getSearchSuggestions(query: String): Flow<ResponseResult<SearchSuggestionsData>> {
        return remoteDataSource.getSearchSuggestions(query)
    }

    override fun getSearchFilters(): Flow<ResponseResult<SearchFiltersData>> {
        return remoteDataSource.getSearchFilters()
    }

    override fun getWatchlist(page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> {
        return remoteDataSource.fetchWatchlist(page, limit)
    }

    override fun getPersonDetails(personId: String, page: Int, limit: Int): Flow<ResponseResult<PersonDetailsData>> {
        return remoteDataSource.fetchPersonDetails(personId, page, limit)
    }

    override fun getGenreMovies(genreId: String, page: Int, limit: Int): Flow<ResponseResult<GenreMoviesData>> {
        return remoteDataSource.fetchGenreMovies(genreId, page, limit)
    }

    override fun getWatchHistory(page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> {
        return remoteDataSource.fetchWatchHistory(page, limit)
    }

    override fun removeFromWatchHistory(movieId: String): Flow<ResponseResult<Unit>> {
        return remoteDataSource.removeFromWatchHistory(movieId)
    }

    override fun clearWatchHistory(): Flow<ResponseResult<Unit>> {
        return remoteDataSource.clearWatchHistory()
    }

    override fun removeFromContinueWatching(movieId: String): Flow<ResponseResult<Unit>> {
        return remoteDataSource.removeFromContinueWatching(movieId)
    }

    override fun getMovieDetails(movieId: String): Flow<ResponseResult<MovieDetailsData>> {
        return remoteDataSource.fetchMovieDetails(movieId)
    }

    override fun createPlaybackSession(movieId: String, episodeId: String?): Flow<ResponseResult<PlaybackSessionData>> {
        return remoteDataSource.createPlaybackSession(movieId, episodeId)
    }

    override fun sendPlaybackHeartbeat(request: PlaybackHeartbeatRequest): Flow<ResponseResult<Unit>> {
        return remoteDataSource.sendPlaybackHeartbeat(request)
    }

    override fun stopPlayback(request: PlaybackStopRequest): Flow<ResponseResult<Unit>> {
        return remoteDataSource.stopPlayback(request)
    }

    override fun checkWatchlistStatus(movieId: String): Flow<ResponseResult<WatchlistStatusData>> {
        return remoteDataSource.checkWatchlistStatus(movieId)
    }

    override fun addToWatchlist(movieId: String): Flow<ResponseResult<Unit>> {
        return remoteDataSource.addToWatchlist(movieId)
    }

    override fun removeFromWatchlist(movieId: String): Flow<ResponseResult<Unit>> {
        return remoteDataSource.removeFromWatchlist(movieId)
    }

    override fun likeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> {
        return remoteDataSource.likeMovie(movieId)
    }

    override fun unlikeMovie(movieId: String): Flow<ResponseResult<MovieLikeStatusData>> {
        return remoteDataSource.unlikeMovie(movieId)
    }
}
