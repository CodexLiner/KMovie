package me.meenagopal24.kmovie.domain.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.model.HomeFeed
import me.meenagopal24.kmovie.domain.model.Movie

interface MovieRepository {
    fun getHomeFeed(): Flow<ResponseResult<HomeFeed>>
    fun getFeaturedMovies(): Flow<ResponseResult<List<Movie>>>
    fun getTrendingMovies(): Flow<ResponseResult<List<Movie>>>
    fun getPopularMovies(): Flow<ResponseResult<List<Movie>>>
    fun getMovieDetails(movieId: String): Flow<ResponseResult<Movie>>
}
