package me.meenagopal24.kmovie.data.repository

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.data.remote.MovieRemoteDataSource
import me.meenagopal24.kmovie.domain.model.HomeFeed
import me.meenagopal24.kmovie.domain.model.HomeSection
import me.meenagopal24.kmovie.domain.model.Movie
import me.meenagopal24.kmovie.domain.repository.MovieRepository

class MovieRepositoryImpl(
    private val remoteDataSource: MovieRemoteDataSource
) : MovieRepository {

    override fun getHomeFeed(): Flow<ResponseResult<HomeFeed>> {
        return remoteDataSource.fetchHomeData().map { result ->
            when (result) {
                is ResponseResult.Success -> {
                    val dto = result.data
                    val heroMovies = dto.hero?.items?.map { item ->
                        Movie(
                            id = item.id,
                            title = item.title,
                            tagline = "",
                            overview = item.description.orEmpty(),
                            posterPath = remoteDataSource.formatImageUrl(item.posterUrl),
                            backdropPath = remoteDataSource.formatImageUrl(item.backdropUrl),
                            voteAverage = 8.5,
                            releaseDate = item.releaseYear?.toString().orEmpty(),
                            runtime = item.runtime?.let { "${it / 60}h ${it % 60}m" }.orEmpty(),
                            genres = item.genres,
                            contentRating = item.ageRating.orEmpty().ifEmpty { "PG-13" },
                            qualityBadge = "4K UHD"
                        )
                    }.orEmpty()

                    val sections = dto.sections.map { section ->
                        HomeSection(
                            id = section.id,
                            title = section.title,
                            type = section.type.orEmpty().ifEmpty { "movie_carousel" },
                            items = section.items.map { item ->
                                Movie(
                                    id = item.id,
                                    title = item.title,
                                    overview = item.overview.orEmpty(),
                                    posterPath = remoteDataSource.formatImageUrl(item.posterUrl),
                                    backdropPath = remoteDataSource.formatImageUrl(item.backdropUrl),
                                    voteAverage = item.rating ?: 8.0,
                                    releaseDate = item.releaseYear?.toString() ?: item.releaseDate.orEmpty(),
                                    runtime = item.runtime?.let { "${it / 60}h ${it % 60}m" }.orEmpty(),
                                    genres = item.genres,
                                    contentRating = item.ageRating.orEmpty().ifEmpty { "PG-13" },
                                    director = item.director.orEmpty()
                                )
                            },
                            hasMore = section.hasMore,
                            destination = section.destination
                        )
                    }

                    ResponseResult.Success(HomeFeed(heroItems = heroMovies, sections = sections))
                }
                is ResponseResult.Error, ResponseResult.NetworkError -> {
                    ResponseResult.Success(remoteDataSource.getMockHomeFeed())
                }
                ResponseResult.Loading -> ResponseResult.Loading
            }
        }
    }

    override fun getFeaturedMovies(): Flow<ResponseResult<List<Movie>>> = flow {
        emit(ResponseResult.Loading)
        try {
            val movies = remoteDataSource.fetchFeaturedMovies()
            emit(ResponseResult.Success(movies))
        } catch (e: Exception) {
            emit(ResponseResult.Error(message = e.message ?: "Failed to fetch featured movies"))
        }
    }

    override fun getTrendingMovies(): Flow<ResponseResult<List<Movie>>> = flow {
        emit(ResponseResult.Loading)
        try {
            val movies = remoteDataSource.fetchTrendingMovies()
            emit(ResponseResult.Success(movies))
        } catch (e: Exception) {
            emit(ResponseResult.Error(message = e.message ?: "Failed to fetch trending movies"))
        }
    }

    override fun getPopularMovies(): Flow<ResponseResult<List<Movie>>> = flow {
        emit(ResponseResult.Loading)
        try {
            val movies = remoteDataSource.fetchPopularMovies()
            emit(ResponseResult.Success(movies))
        } catch (e: Exception) {
            emit(ResponseResult.Error(message = e.message ?: "Failed to fetch movies"))
        }
    }

    override fun getMovieDetails(movieId: String): Flow<ResponseResult<Movie>> = flow {
        emit(ResponseResult.Loading)
        try {
            val movie = remoteDataSource.fetchMovieDetails(movieId)
            if (movie != null) {
                emit(ResponseResult.Success(movie))
            } else {
                emit(ResponseResult.Error(message = "Movie not found"))
            }
        } catch (e: Exception) {
            emit(ResponseResult.Error(message = e.message ?: "Failed to fetch movie details"))
        }
    }
}
