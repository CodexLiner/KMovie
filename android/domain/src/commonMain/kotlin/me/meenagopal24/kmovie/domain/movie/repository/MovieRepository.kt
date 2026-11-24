package me.meenagopal24.kmovie.domain.movie.repository

import kotlinx.coroutines.flow.Flow
import me.meenagopal24.kmovie.common.utils.ResponseResult
import me.meenagopal24.kmovie.domain.movie.models.HomeData
import me.meenagopal24.kmovie.domain.movie.models.Movie

interface MovieRepository {
    fun getHomeFeed(): Flow<ResponseResult<HomeData>>
    fun getMovieDetails(movieId: String): Flow<ResponseResult<Movie>>
}
