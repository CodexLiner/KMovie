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
    override fun getPopularMovies(): Flow<ResponseResult<List<Movie>>> = flow {
        emit(ResponseResult.Loading)
        try {
            val movies = remoteDataSource.fetchPopularMovies()
            emit(ResponseResult.Success(movies))
        } catch (e: Exception) {
            emit(ResponseResult.Error(message = e.message ?: "Failed to fetch movies"))
        }
    }
}
