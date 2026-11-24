package me.meenagopal24.kmovie.data.repository

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.data.remote.MovieRemoteDataSource
import me.meenagopal24.kmovie.domain.model.Movie
import me.meenagopal24.kmovie.domain.repository.MovieRepository

class MovieRepositoryImpl(
    private val remoteDataSource: MovieRemoteDataSource
) : MovieRepository {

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
