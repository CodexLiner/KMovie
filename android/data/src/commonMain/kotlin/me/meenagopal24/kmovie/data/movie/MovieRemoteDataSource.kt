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

interface MovieRemoteDataSource {
    fun fetchHomeData(): Flow<ResponseResult<HomeData>>
    fun fetchSectionItems(sectionId: String, page: Int, limit: Int): Flow<ResponseResult<HomeSection>>
    fun fetchCollectionMovies(collectionId: String, page: Int, limit: Int): Flow<ResponseResult<List<Movie>>>
    fun searchMovies(
        query: String? = null,
        genre: String? = null,
        isPremium: Boolean? = null,
        sortBy: String? = null,
        page: Int = 1,
        limit: Int = 20
    ): Flow<ResponseResult<SearchResultData>>
    fun getSearchSuggestions(query: String): Flow<ResponseResult<SearchSuggestionsData>>
    fun getSearchFilters(): Flow<ResponseResult<SearchFiltersData>>
    fun fetchWatchlist(page: Int = 1, limit: Int = 20): Flow<ResponseResult<List<Movie>>>
    fun fetchPersonDetails(personId: String, page: Int = 1, limit: Int = 20): Flow<ResponseResult<PersonDetailsData>>
    fun fetchGenreMovies(genreId: String, page: Int = 1, limit: Int = 20): Flow<ResponseResult<GenreMoviesData>>
    fun fetchWatchHistory(page: Int = 1, limit: Int = 20): Flow<ResponseResult<List<Movie>>>
    fun removeFromWatchHistory(movieId: String): Flow<ResponseResult<Unit>>
    fun clearWatchHistory(): Flow<ResponseResult<Unit>>
    fun removeFromContinueWatching(movieId: String): Flow<ResponseResult<Unit>>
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
                    episodeId = episodeId?.takeIf { it.isNotBlank() },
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

    override fun searchMovies(
        query: String?,
        genre: String?,
        isPremium: Boolean?,
        sortBy: String?,
        page: Int,
        limit: Int
    ): Flow<ResponseResult<SearchResultData>> = executeNetworkCall {
        httpClient.get("search") {
            if (!query.isNullOrBlank()) parameter("q", query)
            if (!genre.isNullOrBlank()) parameter("genre", genre)
            if (isPremium != null) parameter("isPremium", isPremium)
            if (!sortBy.isNullOrBlank()) parameter("sortBy", sortBy)
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun getSearchSuggestions(query: String): Flow<ResponseResult<SearchSuggestionsData>> = executeNetworkCall {
        httpClient.get("search/suggestions") {
            parameter("q", query)
        }
    }

    override fun getSearchFilters(): Flow<ResponseResult<SearchFiltersData>> = executeNetworkCall {
        httpClient.get("search/filters")
    }

    override fun fetchWatchlist(page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> = executeNetworkCall {
        httpClient.get("users/me/watchlist") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun fetchPersonDetails(personId: String, page: Int, limit: Int): Flow<ResponseResult<PersonDetailsData>> = executeNetworkCall {
        httpClient.get("people/$personId") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun fetchGenreMovies(genreId: String, page: Int, limit: Int): Flow<ResponseResult<GenreMoviesData>> = executeNetworkCall {
        httpClient.get("genres/$genreId/movies") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun fetchWatchHistory(page: Int, limit: Int): Flow<ResponseResult<List<Movie>>> = executeNetworkCall {
        httpClient.get("users/me/watch-history") {
            parameter("page", page)
            parameter("limit", limit)
        }
    }

    override fun removeFromWatchHistory(movieId: String): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.delete("users/me/watch-history/$movieId")
    }

    override fun clearWatchHistory(): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.delete("users/me/watch-history")
    }

    override fun removeFromContinueWatching(movieId: String): Flow<ResponseResult<Unit>> = executeNetworkCall {
        httpClient.delete("users/me/continue-watching/$movieId")
    }
}
